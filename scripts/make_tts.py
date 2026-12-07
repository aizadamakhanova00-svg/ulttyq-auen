"""Гид сөздерінің қазақша дауыс жазбаларын жасау.

Дауыс: Microsoft Edge «kk-KZ-AigulNeural» (edge-tts кітапханасы арқылы).
Файл аты — сөйлемнің FNV-1a хэші (UTF-8), сайттағы src/audio/speech.ts дәл осылай іздейді.
Қолдану:  python scripts/make_tts.py scripts/guide-texts.json src/assets/tts
"""
import asyncio, json, os, subprocess, sys, tempfile

import edge_tts
import imageio_ffmpeg

VOICE = "kk-KZ-AigulNeural"
RATE = "-6%"


def fnv1a(text: str) -> str:
    h = 0x811C9DC5
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


async def one(text: str, out_dir: str, sem: asyncio.Semaphore):
    path = os.path.join(out_dir, fnv1a(text) + ".mp3")
    if os.path.exists(path):
        return "skip"
    async with sem:
        with tempfile.TemporaryDirectory() as td:
            raw = os.path.join(td, "raw.mp3")
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(text, VOICE, rate=RATE).save(raw)
                    break
                except Exception as e:  # желі қатесі — қайталау
                    if attempt == 3:
                        raise
                    await asyncio.sleep(2 + attempt * 3)
            subprocess.run(
                [imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y", "-i", raw, "-ac", "1", "-b:a", "32k", path],
                check=True,
            )
    return "new"


async def main():
    texts = json.load(open(sys.argv[1], encoding="utf-8"))
    out_dir = sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    sem = asyncio.Semaphore(4)
    res = await asyncio.gather(*(one(t, out_dir, sem) for t in texts))
    keep = {fnv1a(t) + ".mp3" for t in texts}
    removed = [f for f in os.listdir(out_dir) if f.endswith(".mp3") and f not in keep]
    for f in removed:
        os.remove(os.path.join(out_dir, f))
    print(f"жаңа: {res.count('new')}, бұрыннан бар: {res.count('skip')}, өшірілді: {len(removed)}")


asyncio.run(main())
