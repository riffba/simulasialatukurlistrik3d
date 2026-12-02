"""Membuat 3 efek suara untuk LabUkur: salah.wav (salah sambung), benar.wav (sambungan benar), klik.wav (putar knop).

Jalankan sekali:  python buat_aset.py        (butuh: pip install numpy scipy)
Hasil otomatis masuk ke  ../lab-ukur/assets/audio/  (relatif terhadap lokasi skrip ini).
Folder lain bisa dipilih:  python buat_aset.py "D:/folder/tujuan"
"""
import os
import sys
import numpy as np
from scipy.io import wavfile

SR = 44100
LOKASI = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(LOKASI, "..", "lab-ukur", "assets", "audio")
OUT = os.path.normpath(OUT)
os.makedirs(OUT, exist_ok=True)

def waktu(detik):
    return np.linspace(0, detik, int(SR * detik), False)

def simpan(nama, sinyal):
    sinyal = sinyal / np.max(np.abs(sinyal))
    wavfile.write(os.path.join(OUT, f"{nama}.wav"), SR, (sinyal * 0.6 * 32767).astype(np.int16))

# SALAH: dua dengung rendah (gelombang kotak 220 Hz) dengan jeda singkat
t = waktu(0.25)
dengung = np.sign(np.sin(2 * np.pi * 220 * t)) * np.exp(-t * 3)
simpan("salah", np.concatenate([dengung, np.zeros(int(SR * 0.08)), dengung]))

# BENAR: dua nada naik yang lembut (880 Hz lalu 1320 Hz)
t = waktu(0.15)
nada = lambda f: np.sin(2 * np.pi * f * t) * np.exp(-t * 8)
simpan("benar", np.concatenate([nada(880), nada(1320)]))

# KLIK: bunyi "klik" mekanis pendek (~40 ms) = ketukan rendah + percikan noise yang cepat meredam
rng = np.random.default_rng(1)
t = waktu(0.04)
klik = (np.sin(2 * np.pi * 900 * t) * np.exp(-t * 160)
        + 0.7 * rng.uniform(-1, 1, t.size) * np.exp(-t * 400))
simpan("klik", klik)

print("Selesai. File ada di:", OUT)
