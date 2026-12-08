import json
import os
import subprocess
import time

GENRE_SKILL_MAP = {
    "RAC": "genre-racing",
    "ADV": "genre-adventure",
    "PUZ": "genre-puzzle",
    "SPO": "genre-sports",
    "SUR": "genre-survival",
    "PLA": "genre-platformers",
    "SIM": "genre-simulation",
    "STR": "genre-strategy",
    "MUL": "genre-multiplayer",
    "CAS": "genre-arcade",
}

INSPECT_SCHEMA = {
    "type": "object",
    "properties": {
        "game_id": {"type": "string"},
        "module_path": {"type": "string"},
        "genre": {"type": "string"},
        "tier": {"type": "string"},
        "existing_strengths": {"type": "array", "items": {"type": "string"}},
        "weaknesses": {"type": "array", "items": {"type": "string"}},
        "level_scaling_present": {"type": "boolean"},
        "mobile_touch_present": {"type": "boolean"},
    },
    "required": ["game_id", "module_path", "genre", "weaknesses", "level_scaling_present"],
}

SPEC_SCHEMA = {
    "type": "object",
    "properties": {
        "genre_skill": {"type": "string"},
        "gameplay_upgrades": {"type": "array", "items": {"type": "string"}},
        "visual_upgrades": {"type": "array", "items": {"type": "string"}},
        "acceptance_checks": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["genre_skill", "gameplay_upgrades", "visual_upgrades", "acceptance_checks"],
}

IMPL_SCHEMA = {
    "type": "object",
    "properties": {
        "modified_files": {"type": "array", "items": {"type": "string"}},
        "changes_summary": {"type": "array", "items": {"type": "string"}},
        "shared_files_touched": {"type": "boolean"},
    },
    "required": ["modified_files", "changes_summary", "shared_files_touched"],
}

QA_SCHEMA = {
    "type": "object",
    "properties": {
        "build_passed": {"type": "boolean"},
        "foundation_passed": {"type": "boolean"},
        "portal_ui_passed": {"type": "boolean"},
        "qa_runner_passed": {"type": "boolean"},
        "desktop_avg_fps": {"type": "number"},
        "desktop_1pct_low": {"type": "number"},
        "desktop_p95_ms": {"type": "number"},
        "desktop_heap_delta_mb": {"type": "number"},
        "mobile_avg_fps": {"type": "number"},
        "mobile_1pct_low": {"type": "number"},
        "mobile_p95_ms": {"type": "number"},
        "errors": {"type": "array", "items": {"type": "string"}},
        "failed_assets": {"type": "array", "items": {"type": "string"}},
        "screenshots": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["build_passed", "qa_runner_passed", "desktop_avg_fps", "mobile_avg_fps", "errors"],
}

REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "approved": {"type": "boolean"},
        "feedback": {"type": "string"},
        "known_limitations": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["approved", "feedback", "known_limitations"],
}


async def process_single_game(game_id, ws_mode="inherit", deep_qa=False, forbid_shared=False):
    t0 = time.time()
    prefix = game_id.split("-")[0].upper()
    genre_skill = GENRE_SKILL_MAP.get(prefix, "genre-arcade")
    mod_file = f"src/games-v2/{game_id.lower()}.js"

    phase(f"{game_id}: Inspection & Genre Spec")
    inspect_task = agent(
        f"""Inspect game {game_id} in Vortex Arcade 2.0.
Read GAME_CATALOGUE_200.json entry for {game_id} and read {mod_file}.
Identify existing strengths, visual/gameplay/progression/mobile weaknesses, whether this.level (1-30) scales gameplay, and mobile touch support.
Never claim a feature is missing without checking the file. Return structured JSON via finish.""",
        schema=INSPECT_SCHEMA,
        role=f"Game Inspector ({game_id})",
        model="flash",
    )
    spec_task = agent(
        f"""You are the Genre Specialist for {game_id}.
Read .agents/skills/{genre_skill}/SKILL.md and GAME_CATALOGUE_200.json entry for {game_id}.
Produce concrete gameplay upgrades (including 1-30 this.level scaling, win/fail states, controls), visual upgrades, and acceptance checks appropriate to this genre. Return JSON via finish.""",
        schema=SPEC_SCHEMA,
        role=f"Genre Specialist ({game_id})",
        model="flash",
    )
    inspection, genre_spec = await parallel([inspect_task, spec_task], lambda t: t)

    shared_rule = (
        "STRICTLY FORBIDDEN: Do NOT edit any file under src/shared/v2/. Edit ONLY " + mod_file + "."
        if forbid_shared
        else f"Keep edits focused on {mod_file}. Only touch src/shared/v2/ if strictly necessary and safe for all other games."
    )

    phase(f"{game_id}: Gameplay & Visual Implementation")
    impl = await agent(
        f"""You are the Gameplay & Visual Quality Engineer for {game_id} ({mod_file}).
{shared_rule}
Preserve the exported class name, game ID, BaseCanvas2DGame/BaseThreeGame lifecycle, and portal contracts.
Inspection findings: {json.dumps(inspection)}
Genre Specification ({genre_skill}): {json.dumps(genre_spec)}

Implement meaningful, genuinely functional upgrades in {mod_file}:
1. Real 30-stage progression driven by this.level (1-30) with balanced difficulty, objectives, win (finishStage) and fail (failGame) conditions.
2. Responsive desktop keyboard/mouse AND mobile pointer/touch controls (min 40px tap targets if on-canvas buttons).
3. Distinct, polished visuals (sky/environment layers, crisp entity silhouettes, particles, feedback, HUD) without duplicating generic stubs.
Return JSON via finish.""",
        schema=IMPL_SCHEMA,
        role=f"Gameplay & Visual Engineer ({game_id})",
        type_name="self",
        workspace=ws_mode,
        model="inherit",
    )

    deep_flag = " --deep" if deep_qa else ""
    phase(f"{game_id}: Build, QA & Performance")
    qa = await agent(
        f"""You are the QA & Performance Engineer for {game_id}.
Run these exact commands in C:\\Users\\dhruv\\.gemini\\antigravity\\scratch\\vortex-arcade:
1. npm run build
2. node test-platform-foundation.mjs
3. node test-portal-ui.mjs
4. node scripts/factory/qa_runner.mjs {game_id}{deep_flag}

Inspect the generated screenshots in reports/factory/screenshots/{game_id}-desktop.png and {game_id}-mobile.png using read_file to visually verify layout, HUD readability, and rendering.
Report exact observed metrics via finish.""",
        schema=QA_SCHEMA,
        role=f"QA Engineer ({game_id})",
        type_name="self",
        workspace=ws_mode,
        model="flash",
    )

    phase(f"{game_id}: Independent Review")
    review = await agent(
        f"""You are the Independent Reviewer for {game_id}.
Read .agents/skills/{genre_skill}/SKILL.md, inspect git diff for {mod_file}, read reports/factory/screenshots/{game_id}-desktop.png and {game_id}-mobile.png, and audit QA results: {json.dumps(qa)}.
Reject (approved: false) if:
- Build, foundation, portal UI, or qa_runner failed
- Console/runtime errors or failed assets > 0
- Gameplay or this.level (1-30) progression is superficial or broken
- Mobile layout clips or overlaps
Otherwise approve (approved: true). Return JSON via finish.""",
        schema=REVIEW_SCHEMA,
        role=f"Independent Reviewer ({game_id})",
        type_name="self",
        workspace=ws_mode,
        model="flash",
    )

    if not review["approved"]:
        phase(f"{game_id}: Repair Cycle")
        impl = await agent(
            f"""Repair {game_id} ({mod_file}) based on Independent Reviewer rejection:
{review['feedback']}
{shared_rule}
Fix all reported issues and return updated JSON via finish.""",
            schema=IMPL_SCHEMA,
            role=f"Repair Engineer ({game_id})",
            type_name="self",
            workspace=ws_mode,
            model="inherit",
        )
        qa = await agent(
            f"""Re-run full verification for {game_id}:
1. npm run build
2. node test-platform-foundation.mjs
3. node test-portal-ui.mjs
4. node scripts/factory/qa_runner.mjs {game_id}{deep_flag}
Return exact metrics via finish.""",
            schema=QA_SCHEMA,
            role=f"QA Re-Verify ({game_id})",
            type_name="self",
            workspace=ws_mode,
            model="flash",
        )
        review = await agent(
            f"""Final Independent Review for {game_id} after repair.
Audit git diff for {mod_file}, screenshots, and QA telemetry: {json.dumps(qa)}.
Return approved true/false via finish.""",
            schema=REVIEW_SCHEMA,
            role=f"Final Reviewer ({game_id})",
            type_name="self",
            workspace=ws_mode,
            model="flash",
        )

    elapsed = round(time.time() - t0, 1)
    all_ok = (
        qa["build_passed"]
        and qa["qa_runner_passed"]
        and len(qa["errors"]) == 0
        and len(qa["failed_assets"]) == 0
        and review["approved"]
    )
    status = "Independently approved" if all_ok else ("Performance verified" if qa["qa_runner_passed"] else "Implemented")

    payload = {
        "id": game_id,
        "factoryStatus": status,
        "approvalStatus": "Approved" if review["approved"] else f"Rejected: {review['feedback']}",
        "assignedWorkflow": f"upgrade_game_workflow ({genre_skill})",
        "timeTakenSec": elapsed,
        "changesSummary": impl["changes_summary"],
        "knownLimitations": review["known_limitations"],
        "perfMetrics": {
            "desktopAvgFps": qa["desktop_avg_fps"],
            "desktop1PctLow": qa["desktop_1pct_low"],
            "desktopP95Ms": qa["desktop_p95_ms"],
            "desktopHeapDeltaMB": qa["desktop_heap_delta_mb"],
            "mobileAvgFps": qa["mobile_avg_fps"],
            "mobile1PctLow": qa["mobile_1pct_low"],
            "mobileP95Ms": qa["mobile_p95_ms"],
        },
        "verificationCategories": {
            "build": qa["build_passed"],
            "launchClose": qa["qa_runner_passed"],
            "coreGameplay": qa["qa_runner_passed"],
            "controls": qa["qa_runner_passed"],
            "objectivesLevels": qa["qa_runner_passed"],
            "visualQuality": review["approved"],
            "noErrorsOrMissingAssets": len(qa["errors"]) == 0 and len(qa["failed_assets"]) == 0,
            "desktopAndMobile": qa["qa_runner_passed"],
            "performance": qa["desktop_avg_fps"] >= 50 and qa["mobile_avg_fps"] >= 48,
            "regression": qa["foundation_passed"] and qa["portal_ui_passed"],
            "independentReview": review["approved"],
        },
    }

    os.makedirs("reports/factory", exist_ok=True)
    payload_path = f"reports/factory/{game_id}-payload.json"
    with open(payload_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    subprocess.run(
        ["node", "scripts/factory/update_tracker.mjs", "--apply", payload_path],
        check=True,
    )
    log(f"{game_id} finished in {elapsed}s -> {status}")
    return payload


mode = args.get("mode", "upgrade")
if mode == "batch":
    game_ids = args.get("game_ids", [])
    results = await parallel(
        game_ids,
        lambda gid: process_single_game(gid, ws_mode="share", deep_qa=False, forbid_shared=True),
    )
    print(json.dumps(results, indent=2))
elif mode == "pipeline":
    game_ids = args.get("game_ids", [])
    results = await pipeline(
        game_ids,
        lambda gid: process_single_game(gid, ws_mode="inherit", deep_qa=False, forbid_shared=True),
    )
    print(json.dumps(results, indent=2))
else:
    gid = args["game_id"]
    deep = bool(args.get("deep", False))
    res = await process_single_game(gid, ws_mode="inherit", deep_qa=deep, forbid_shared=False)
    print(json.dumps(res, indent=2))
