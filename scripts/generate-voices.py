"""
Generates warm, natural human-sounding Chinese voiceover MP3s for all 10 built-in
TapGuide tutorials (43 steps) + 2 completion celebration clips using Microsoft's
zh-CN-XiaoxiaoNeural neural voice via edge-tts.

Output: public/audio/<id>.mp3 (~15-30 KB each, ~1 MB total, zero runtime API keys).
"""
import asyncio
import os
import re
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
TEMPLATES_TS = ROOT / "src" / "data" / "templates.ts"
OUT_DIR = ROOT / "public" / "audio"
VOICE = "zh-CN-XiaoxiaoNeural"
RATE = "-8%"

# Minor pronunciation polish so neural speech sounds 100% natural (never reads punctuation awkwardly)
SPEECH_OVERRIDES = {
    "hosp-3": "选明天有号的张明医生，点右下角青绿色按钮，余6号挂号。",
    "hosp-4": "挑个不赶早的时间，点标着推荐的，上午九点到九点半。",
    "font-3": "点中间橙色字母A的这一栏，字体大小与粗细。",
    "bc-2": "在最近通话里，点那个红色号码最右边的蓝色小圆圈，字母 i。",
    "wifi-3": "在下面的网络里，找咱家路由器上写的名字，Wang Home 5G，点一下。",
}

COMPLETION_CLIPS = {
    "done-guided": "太棒啦，第一遍全都学会了！接下来关掉红圈，自己再试一遍吧！",
    "done-blind": "太厉害啦，不看红圈全都点对了，您彻底学会啦，真手机上放心用吧！",
}


def parse_steps_from_templates():
    text = TEMPLATES_TS.read_text(encoding="utf-8")
    # Split by tutorial blocks so we know step numbers (1..N) per tutorial
    blocks = re.split(r"id:\s*'(tpl-[^']+)'", text)
    items = []
    for i in range(1, len(blocks), 2):
        tpl_id = blocks[i]
        body = blocks[i + 1]
        # Match makeRealStep('screen', 'stepId', 'caption', 'dialectHint')
        pattern = re.compile(
            r"makeRealStep\(\s*'[^']+'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,?\s*\)",
            re.DOTALL,
        )
        matches = pattern.findall(body)
        for step_num, (step_id, caption, hint) in enumerate(matches, start=1):
            spoken = SPEECH_OVERRIDES.get(step_id, hint)
            # Strip corner brackets so phrasing flows like real speech
            spoken = spoken.replace("「", "").replace("」", "").replace("·", " ")
            full_line = f"第{step_num}步，{spoken}"
            items.append((step_id, full_line, tpl_id))
    return items


async def synth_one(sem: asyncio.Semaphore, clip_id: str, line: str):
    out_path = OUT_DIR / f"{clip_id}.mp3"
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(line, VOICE, rate=RATE)
                await comm.save(str(out_path))
                size_kb = out_path.stat().st_size / 1024
                print(f"OK  {clip_id:12s} ({size_kb:5.1f} KB)  {line}")
                return
            except Exception as err:
                if attempt == 2:
                    raise
                await asyncio.sleep(1.0 * (attempt + 1))


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    steps = parse_steps_from_templates()
    assert len(steps) == 43, f"Expected 43 steps, parsed {len(steps)}"

    sem = asyncio.Semaphore(4)
    tasks = [synth_one(sem, sid, line) for sid, line, _ in steps]
    tasks += [synth_one(sem, cid, line) for cid, line in COMPLETION_CLIPS.items()]
    await asyncio.gather(*tasks)

    total_kb = sum(p.stat().st_size for p in OUT_DIR.glob("*.mp3")) / 1024
    print(f"\nGenerated {len(tasks)} human-voice MP3 clips ({total_kb:.0f} KB total) in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
