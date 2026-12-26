# Shedwise

[Open the weaving planner · 打开交互演示](https://loaff123.github.io/shedwise/)

Harbour needs ten different sheds. On a six-treadle loom you can weave all 44 picks with three pedals on each side and just eight two-foot presses. Shedwise finds the tie-up and checks every crossing against the original lift plan.

Designed for **independent rising-shed jack looms**. Each foot may press one pedal or rest. Do not transfer the tie-up directly to counterbalance or countermarch looms. Check actual sheds, available slack, floats and pedal reach before weaving. The examples have been verified digitally only.

## Try Harbour

Run `node cli.mjs` with Node 22+ in this directory. No install or network is needed. Expect ten distinct lifts and an objective of `[8, 6, 12]` for paired picks, installed pedals and cords.

```sh
node cli.mjs sampler.wif 3 3 sheet > harbour.txt
node cli.mjs sampler.wif 3 3 wif > harbour.wif
node cli.mjs tide 5 5 json > tide.json
```

| Pedal | Shafts raised | Pedal | Shafts raised |
|---|---|---|---|
| L1 | 1, 2 | R1 | 2, 3 |
| L2 | 1, 3 | R2 | 1, 4 |
| L3 | 2, 4 | R3 | 3, 4 |

To open the interactive planner locally run `python3 -m http.server 3000 --bind 127.0.0.1` and visit http://127.0.0.1:3000/ . Modules and the search worker require HTTP. No external service is used.

1. In **Tie-up**, add shaft 1 to R1. Eight picks change and 64 crossings turn red. Jump to the first mismatch at pick 8. Use Tab and Space to toggle cords, and arrow keys on the slider to step through the fabric.
2. Restore the tie-up, then change the left and right counts to four each. Two-foot picks fall from eight to four. With two pedals per side the draft is impossible.
3. Open **Tide** for an eight-shaft design with 14 lifts. Compare four pedals on each side against five. Save the sheet with the WIF. The sheet retains the foot assignments.

## Inputs and outputs

Use the editor, open a WIF, or run `node cli.mjs FILE LEFT RIGHT FORMAT`. Formats are summary, json, sheet and wif. Use new output names to keep originals. Built-ins are harbor, tide, eight and triangle. The command exits with 0 for optimal, 1 for rejected input, 2 for proven impossible and 3 for a search limit. A limited search may emit a verified provisional plan. Always check the status.

- WIF 1.1 input requires an explicit rising shed, one shaft per end and complete numbered threading with either a liftplan or tie-up plus treadling. Both representations must agree if supplied. Only structural information is imported. Colours are replaced and notes, spacing, yarn settings and other metadata are discarded. Exported pedals are contiguous, used left pedals first and used right pedals next. The file alone does not encode a left/right boundary.
- JSON is a draft object, for example `{"shafts":3,"left":2,"right":2,"threading":[1,2,3],"lifts":[1,2,4,3,5,6]}`. Each lift is a bit mask with shaft 1 worth 1, shaft 2 worth 2 and shaft 3 worth 4. The graphical editor uses shaft numbers instead. A zero press in a plan means the foot rests.
- Limits are 2–8 shafts, 1–5 pedals per foot, 2–512 ends, 1–512 picks and 250 KB per input file. Every shaft must appear in the threading. Every pick raises at least one but fewer than all shafts. Files stay on the local machine. Inspect exported drafts before sharing.

## Reproduce

Run `sh tests/run.sh` for the offline suite. See [gates](ACCEPTANCE.md), [proof, assumptions and tests](REPORT.md), [raw comparisons](results.json) and [MIT licence](LICENSE).

For browser and independent reader checks use a Chromium installation, Node and Python 3.12. Set CHROMIUM if the executable is outside /usr/bin/chromium. Use a fresh output directory.

```sh
npm ci --ignore-scripts
python3 -m venv .venv
.venv/bin/python -m pip install -r tests/requirements.txt
mkdir captures
CAPTURE=captures READER_PYTHON=.venv/bin/python BROWSER_TESTS=1 sh tests/run.sh
```

## 中文使用说明

海港织谱需要 10 种开口。左右各 3 块踏板即可完成 44 次投纬，其中 8 次需要双脚同时踩，共用 12 根系绳。程序先减少双脚同时踩的次数，再依次减少踏板和系绳数。只适用于独立上升开口的 Jack 式织机。示例经过数字验证，尚未上机试织。请检查实际开口、系绳余量、浮长和踏板位置，不要直接套用到平衡式或对向式织机。

执行 `node cli.mjs` 即可离线运行。用 `node cli.mjs sampler.wif 3 3 sheet` 查看逐行踏法，将最后的 sheet 改为 wif 可输出织谱。命令行退出码 0 表示已证明最优，1 表示输入错误，2 表示已证明无解，3 表示达到搜索上限。上限内找到的可行方案可能并非最优。

运行 `python3 -m http.server 3000 --bind 127.0.0.1` 后打开 http://127.0.0.1:3000/ 并选择简体中文。在系绳表里给 R1 加上第 1 综框，查看 64 个错误交点，再跳到第 8 次投纬检查。点击复原即可导出。左右各改为 4 块踏板后，双脚投纬减至 4 次。潮汐织谱可测试八综织机。

可在编辑器逐行输入提升的综框编号，或导入带明确上升开口声明的 WIF 1.1。每根经线只穿一个综框，穿综和提综表须完整。也可输入系绳与踏法表。只保留织物结构，颜色会替换，备注和纱线参数会丢弃。建议同时保存系绳清单，WIF 文件本身不区分左右脚。文件只在浏览器本地处理。

离线测试执行 `sh tests/run.sh`。浏览器及第三方读谱验证按上方命令准备环境。方法和边界见 REPORT.md，原始结果见 results.json。
