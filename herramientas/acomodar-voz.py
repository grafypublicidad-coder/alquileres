"""Corta una voz por frases (en los silencios) y pone cada una en el cuadro que le toca (30 fps).
Uso: python3 herramientas/acomodar-voz.py entrada.mp3 salida.wav cuadros_totales corte:cuadro corte:cuadro ...
O con tramos exactos: inicio-fin:cuadro inicio-fin:cuadro ...
corte = segundo aproximado en que empieza la frase en la entrada; cuadro = dónde tiene que empezar en el video."""
import array, math, subprocess, sys
ent, sal, total, *pares = sys.argv[1:]
R = 48000
d = array.array('h', subprocess.run(['ffmpeg', '-v', 'error', '-i', ent, '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], capture_output=True, check=True).stdout)
V = R // 100
db = [20 * math.log10(1 + math.sqrt(sum(x * x for x in d[i:i + V]) / V)) for i in range(0, len(d) - V, V)]
if '-' in pares[0]:  # tramos ya medidos (ffmpeg silencedetect): se usan tal cual, con 40 ms de aire
    marcas = [(float(p.split('-')[0]), float(p.split('-')[1].split(':')[0]), int(p.split(':')[1])) for p in pares]
else: marcas = None
if marcas: pares = [f'{a}:{f}' for a, _, f in marcas]
cortes, cuadros = zip(*((float(a), int(b)) for a, b in (p.split(':') for p in pares)))
def silencio(c):
    if c == 0: return 0
    i = min(range(int(c * 100) - 45, int(c * 100) + 12), key=lambda k: sum(db[k - 3:k + 4]))
    return i
ini = [silencio(c) for c in cortes] + [len(db)]
out = array.array('h', bytes(2 * int(int(total) / 30 * R)))
fin_ant = 0
for n, f in enumerate(cuadros):
    a, b = ini[n], ini[n + 1]
    piso = db[a] if a else 0
    while a < b and db[a] < 38: a += 1
    while b > a and db[b - 1] < 34: b -= 1
    a, b = max(0, a - 4) * V, min(len(db), b + 8) * V
    if marcas: a, b = max(0, int((marcas[n][0] - .04) * R)), int((marcas[n][1] + .07) * R)
    s, m = int(f / 30 * R), R * 15 // 1000
    assert s >= fin_ant, f'la frase {n + 1} pisa a la anterior'
    for i in range(b - a):
        if s + i < len(out): out[s + i] = int(d[a + i] * min(1, i / m, (b - a - i) / (2 * m)))
    fin_ant = s + b - a
    print(f'{n + 1:2} corte {ini[n] / 100:6.2f}s ({piso:.0f} dB)  cuadros {f}-{math.ceil(fin_ant / R * 30)}')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(R), sal], input=out.tobytes(), check=True)
