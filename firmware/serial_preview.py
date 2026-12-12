"""Local, read-only serial-to-SSE bridge for the Arduino sensor test sketch."""
import json
import queue
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import serial

PORT = 'COM8'
clients = set()
clients_lock = threading.Lock()
fsr_pattern = re.compile(r'FSR mV: Heel=(\d+) \| Midfoot=(\d+) \| Medial=(\d+) \| Lateral=(\d+)')
motion_pattern = re.compile(r'Accel \(g\): X=([-\d.]+) Y=([-\d.]+) Z=([-\d.]+) \| Gyro \(deg/s\): X=([-\d.]+) Y=([-\d.]+) Z=([-\d.]+)')

def publish(data):
    with clients_lock:
        for client in list(clients):
            try:
                client.put_nowait(data)
            except queue.Full:
                pass

def read_serial():
    while True:
        try:
            device = serial.Serial()
            device.port, device.baudrate, device.timeout = PORT, 115200, 1
            device.dtr = False
            device.rts = False
            device.open()
            print(f'Reading {PORT}', flush=True)
            with device:
                for raw in iter(device.readline, None):
                    line = raw.decode('utf-8', errors='replace').strip()
                    m = fsr_pattern.search(line)
                    if m:
                        publish({'kind': 'fsr', 'values': [int(x) for x in m.groups()]})
                    m = motion_pattern.search(line)
                    if m:
                        publish({'kind': 'motion', 'values': [float(x) for x in m.groups()]})
        except (serial.SerialException, OSError) as exc:
            print(f'Serial unavailable: {exc}; retrying', flush=True)
            publish({'kind': 'error', 'message': 'Serial port unavailable'})
            time.sleep(2)

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        origin = self.headers.get('Origin')
        if self.path != '/events' or origin not in ('http://localhost:8081', 'http://localhost:8082'):
            self.send_error(403)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Access-Control-Allow-Origin', origin)
        self.end_headers()
        client = queue.Queue(maxsize=10)
        with clients_lock:
            clients.add(client)
        try:
            while True:
                try:
                    data = client.get(timeout=5)
                    self.wfile.write(('data: ' + json.dumps(data) + '\n\n').encode())
                except queue.Empty:
                    self.wfile.write(b': heartbeat\n\n')
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            with clients_lock:
                clients.discard(client)

if __name__ == '__main__':
    threading.Thread(target=read_serial, daemon=True).start()
    print('USB preview available on 127.0.0.1:18765', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 18765), Handler).serve_forever()
