"""Select IL2CPP methods of interest from script.json -> targets.txt (addr<TAB>name)."""
import json
import re
import sys

SCRIPT_JSON, OUT_TXT = sys.argv[1], sys.argv[2]

PATTERNS = [
    r'^dominoshared\.DominoLogic\.DominoHandler\$\$(GenerateRandomDomino|\.cctor)$',
    r'^dominoshared\.Utility\$\$(GenerateDominoData|UpdateDominoData|NextFloat|HasRollRetry|CalculateGameReward|CalculateLeaderboardScore)$',
    r'^Paeezan\.BSShared\.RandomEx\$\$(Get|GetWithMinMax|GetRandomInt|\.cctor)$',
    r'^Paeezan\.BSShared\.RandomEx\$\$GetRandomMember',
    r'^Paeezan\.BSShared\.RandomEx\$\$GetWeightedRandomMembers',
    r'^Paeezan\.BSShared\.RandomEx\$\$GetRandomMembers',
    r'^Assets\.Scripts\.Gameplay\.Board\$\$(RollOrResetRequest|RollDominoes|DoRollOrResetOnClickedLogic|UpdateDominosFromServer|StartRollResponseTimeoutTimer|SendRollResultFetchRequest|RequestRollRetry|PVEMoreRollsClicked|Roll|OnSubmit|SendScoreToServer|RollAnimationIsFinished|UpdateGameView|UpdateGameView_Duel)$',
    r'^Assets\.Scripts\.Gameplay\.Board\.<RollAnimationIsFinished>d__203\$\$MoveNext$',
    r'^Assets\.Scripts\.Gameplay\.Board\.<StartRollResponseTimeoutTimer>d__213\$\$MoveNext$',
    r'^NetReqHandler\$\$(UpdateGameState|sendFetchRollResultRequest|UpdateGameRollRequest|SendStartGameRequest)$',
    r'^NetReqHandler\$\$sendRequestToServer',
    r'^NetResHandler\$\$(RollDiceRcieved|RollAllDiceRcieved|WelcomeReceived)$',
    r'^DiceRoller\$\$(Roll|RollAllRequest|RollAll|RollResponseRecieved|RollAllResponseRecieved|RollAllCountUps|UpdateProgress)$',
    r'^DiceRoller\.<RollAllCountUps>d__86\$\$MoveNext$',
    r'^Domino\$\$(GenerateDominoValues|SetDominoValue)$',
    r'^PVEGamePopup\$\$(OnPurchaseMoreRollsClickec|IsMoreRollsAdAvailable|GrantMoreRollsAdReward)$',
    r'^Board\$\$get_RollState$',
    r'^Prototype_GrandPrize\$\$',
    r'^BoardClassic\$\$(Roll|Redraw|Pass|Move|SendClassicMode|GetPlayable|CanPlay|TryGet|RequestRedraw|OnRedraw|OnPass|OnTile|IsPlayable)',
    r'^Paeezan\.BSShared\.TimeModule\$\$',
    r'^GameParamEx\$\$',
]
rx = [re.compile(p) for p in PATTERNS]

with open(SCRIPT_JSON, encoding='utf-8') as f:
    sj = json.load(f)

selected = []
for m in sj['ScriptMethod']:
    if any(r.search(m['Name']) for r in rx):
        selected.append(m)

selected.sort(key=lambda m: m['Address'])
seen = set()
with open(OUT_TXT, 'w', encoding='utf-8') as f:
    for m in selected:
        key = (m['Address'], m['Name'])
        if key in seen:
            continue
        seen.add(key)
        f.write('0x%X\t%s\n' % (m['Address'], m['Name']))
print('targets', len(selected))
