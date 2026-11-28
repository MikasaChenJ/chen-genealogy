#!/usr/bin/env python3
"""
解析《江州义门陈·汉王友谅裔伯能公系冀鲁豫陈氏族谱（卷三·1-3册）》
输出明文结构化 JSON 到 data_private/genealogy.json（严禁提交到 Git）
"""

from __future__ import annotations
import json
import os
import re
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
import fitz

ROOT_DIR = Path("/Users/Mikasa/Projects/chen")
OUT_DIR = ROOT_DIR / "data_private"
OUT_DIR.mkdir(parents=True, exist_ok=True)

PDF_FILES = {
    "vol1": ROOT_DIR / "冀鲁陈氏族谱卷三（1）册_Print.pdf",
    "vol2": ROOT_DIR / "冀鲁陈氏族谱卷三（2）册_Print.pdf",
    "vol3": ROOT_DIR / "冀鲁陈氏族谱卷三（3）册_Print.pdf",
}

# 12 个分支定义（页码为 1-based PDF 页码）
BRANCHES = [
    {
        "id": "b01_jinzhong_jinxiao",
        "men": "一门",
        "menLabel": "一门（古城）",
        "name": "(尽忠、尽孝)公分支",
        "vol": "vol1",
        "volNum": 1,
        "treePages": (87, 120),
        "tablePages": (122, 227),
        "expectedCount": 812,
        "genRange": "10–23世",
        "upstreamAncestor": "敖慧公后裔 · 国秀公",
    },
    {
        "id": "b02_jinlian",
        "men": "一门",
        "menLabel": "一门（古城）",
        "name": "尽廉公分支",
        "vol": "vol1",
        "volNum": 1,
        "treePages": (229, 256),
        "tablePages": (258, 336),
        "expectedCount": 604,
        "genRange": "11–23世",
        "upstreamAncestor": "敖慧公后裔",
    },
    {
        "id": "b03_wankui",
        "men": "一门",
        "menLabel": "一门（古城）",
        "name": "万魁公分支",
        "vol": "vol1",
        "volNum": 1,
        "treePages": (338, 354),
        "tablePages": (355, 409),
        "expectedCount": 416,
        "genRange": "9–24世",
        "upstreamAncestor": "敖慧公后裔",
    },
    {
        "id": "b04_jinjie",
        "men": "一门",
        "menLabel": "一门（古城）",
        "name": "尽节公分支",
        "vol": "vol2",
        "volNum": 2,
        "treePages": (4, 24),
        "tablePages": (25, 95),
        "expectedCount": 543,
        "genRange": "11–23世",
        "upstreamAncestor": "敖慧公后裔",
    },
    {
        "id": "b05_shun_yu_tang",
        "men": "一门",
        "menLabel": "一门（古城）",
        "name": "（舜、禹、汤）公分支",
        "vol": "vol2",
        "volNum": 2,
        "treePages": (97, 119),
        "tablePages": (120, 184),
        "expectedCount": 493,
        "genRange": "4–23世",
        "upstreamAncestor": "刚强公（四世） → 敖慧公（五世）",
    },
    {
        "id": "b06_ying",
        "men": "三门",
        "menLabel": "三门",
        "name": "应公支",
        "vol": "vol2",
        "volNum": 2,
        "treePages": (189, 201),
        "tablePages": (202, 240),
        "expectedCount": 278,
        "genRange": "11–24世",
        "upstreamAncestor": "友宏公（四世） → 敖勇公（五世）",
    },
    {
        "id": "b07_wangzhuang",
        "men": "三门",
        "menLabel": "三门",
        "name": "缑氏镇汪庄（顺公、宗圣公）支",
        "vol": "vol2",
        "volNum": 2,
        "treePages": (242, 258),
        "tablePages": (259, 319),
        "expectedCount": 455,
        "genRange": "10–24世",
        "upstreamAncestor": "友宏公（四世） → 敖勇公（五世）",
    },
    {
        "id": "b08_yizhuang",
        "men": "四门",
        "menLabel": "四门",
        "name": "以壮公支",
        "vol": "vol2",
        "volNum": 2,
        "treePages": (322, 335),
        "tablePages": (336, 380),
        "expectedCount": 327,
        "genRange": "4–25世",
        "upstreamAncestor": "胜振公（四世） → 敖峰公（五世）",
    },
    {
        "id": "b09_rizeng_guoxing",
        "men": "二门",
        "menLabel": "二门（府店）",
        "name": "（日增、国兴）公分支",
        "vol": "vol3",
        "volNum": 3,
        "treePages": (8, 16),
        "tablePages": (17, 48),
        "expectedCount": 214,
        "genRange": "6–23世",
        "upstreamAncestor": "纪法公（四世） → 敖哲公（五世） → 斡公（六世）",
    },
    {
        "id": "b10_guoan_jianxuanqiao",
        "men": "二门",
        "menLabel": "二门（府店）",
        "name": "国安（检、选、桥）公分支",
        "vol": "vol3",
        "volNum": 3,
        "treePages": (50, 74),
        "tablePages": (75, 145),
        "expectedCount": 543,
        "genRange": "6–24世",
        "upstreamAncestor": "纪法公（四世） → 敖哲公（五世） → 斡公（六世）",
    },
    {
        "id": "b11_guoan_dianxue",
        "men": "二门",
        "menLabel": "二门（府店）",
        "name": "国安（典学）公分支",
        "vol": "vol3",
        "volNum": 3,
        "treePages": (147, 186),
        "tablePages": (187, 315),
        "expectedCount": 970,
        "genRange": "5–25世",
        "upstreamAncestor": "纪法公（四世） → 敖哲公（五世）",
    },
    {
        "id": "b12_guoan_duxue",
        "men": "二门",
        "menLabel": "二门（府店）",
        "name": "国安（笃学）公分支",
        "vol": "vol3",
        "volNum": 3,
        "treePages": (317, 343),
        "tablePages": (344, 419),
        "expectedCount": 571,
        "genRange": "9–26世",
        "upstreamAncestor": "纪法公（四世） → 敖哲公（五世）",
    },
]

# 福贵公后裔五十个字辈（三世福贵公起为第 1 个字“坤”；第 7 世为“爦”，第 9 世为“鈊”）
GENERATION_CHARS = list("坤锡波枝爦莹鈊溯本燃天地开辟后洪荒御世始三皇传五帝夏后殷周继晋迁东都偃缑邙伊洛长颍川重复兴嵩岳照淮阳")

CN_DIGITS = {"零": 0, "〇": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}


def parse_cn_gen(text: str) -> int | None:
    s = re.sub(r"[\s世]+", "", text)
    if not s:
        return None
    if s.isdigit():
        return int(s)
    if s == "十":
        return 10
    if "十" in s:
        parts = s.split("十")
        tens = 1 if parts[0] == "" else CN_DIGITS.get(parts[0], 0)
        ones = 0 if parts[1] == "" else CN_DIGITS.get(parts[1], 0)
        val = tens * 10 + ones
        return val if val > 0 else None
    if len(s) == 1 and s in CN_DIGITS:
        return CN_DIGITS[s]
    return None


def get_merged_lines(page: fitz.Page, y_tol: float = 3.0):
    """过滤中缝(x0<40 或 x0>540)，按 y 容差合并同行 spans"""
    d = page.get_text("dict")
    raw_spans = []
    for b in d["blocks"]:
        if b["type"] != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                x0, y0, x1, y1 = s["bbox"]
                if 40 <= x0 <= 540 and s["text"]:
                    raw_spans.append((y0, x0, x1, s["text"]))
    raw_spans.sort(key=lambda item: (item[0], item[1]))
    rows = []
    for y0, x0, x1, txt in raw_spans:
        if rows and abs(y0 - rows[-1][0]) <= y_tol:
            rows[-1][1].append((x0, x1, txt))
        else:
            rows.append([y0, [(x0, x1, txt)]])
    out = []
    for y0, sp in rows:
        sp.sort(key=lambda item: item[0])
        joined = "".join(t for _, _, t in sp)
        out.append((y0, sp[0][0], joined, sp))
    return out


def parse_node_label(rest: str) -> tuple[str, str]:
    """从符号后的文本提取谱名与配偶/别名信息"""
    s = rest.strip()
    # 处理双括号，如 "振武(举武)(配关氏)"
    m_double = re.match(r"^([^()（）]+?)\s*[（(]([^()（）]+)[）)]\s*[（(]([^()（）]+)[）)]\s*$", s)
    if m_double:
        name = m_double.group(1).strip()
        alias = m_double.group(2).strip()
        sp = m_double.group(3).strip()
        return name, f"又名{alias} · {sp}"
    # 处理单括号内配偶，如 "尽忠(配王氏)" 或 "法仁(原配王氏 继配侯氏)"
    m = re.match(r"^([^()（）]+?)\s*[（(]([^()（）]+)[）)]\s*$", s)
    if m:
        return m.group(1).strip(), m.group(2).strip()
    # 万一存在末尾未闭合括号
    m2 = re.match(r"^([^()（）]+?)\s*[（(](.+)$", s)
    if m2:
        spouse = m2.group(2).rstrip(")） ").strip()
        return m2.group(1).strip(), spouse
    return s, ""


def parse_branch_tree(doc: fitz.Document, branch: dict):
    """解析单个分支的吊线世系图"""
    p_start, p_end = branch["treePages"]
    nodes = []
    stack: list[tuple[int, str]] = []  # (effective_depth, node_id)
    node_counter = 0

    for pno in range(p_start, p_end + 1):
        page = doc[pno - 1]
        lines = get_merged_lines(page, y_tol=3.0)
        # 统计本页树行的基础左边界（针对个别行缺少前导空格但整体右移的情况，如 vol1 P116）
        tree_rows = []
        for y0, x0, line_str, sp in lines:
            m = re.match(r"^([┃┣┗\s\u3000]*?)([◎★☆])(.*)$", line_str)
            if m:
                tree_rows.append((y0, x0, line_str, m.group(1), m.group(2), m.group(3)))

        if not tree_rows:
            continue

        # 本页有前导符号或空格的最小 x0（通常奇数页约 103.9，偶数页约 47.3-60.4）
        page_min_x0 = min(r[1] for r in tree_rows)

        for y0, x0, line_str, prefix, sym, rest in tree_rows:
            # 替换全角空格若有
            clean_prefix = prefix.replace("\u3000", " ")
            raw_depth = len(clean_prefix)

            # 如果本行没有前导空格，且 x0 比同页最小 x0 明显右移（> 18pt），估算缺失的前导空格数
            # 主要针对 vol1 P116 少数右移文本块；正常奇数页全页都右移时 page_min_x0 同步右移，不会触发
            if raw_depth > 0 and not clean_prefix.startswith(" ") and (x0 - page_min_x0) > 18.0:
                # 在树图字体中，一个半角空格约 4.55pt，或者根据实际偏移推算
                extra = round((x0 - page_min_x0) / 8.6)
                raw_depth += extra

            node_counter += 1
            nid = f"{branch['id']}_{node_counter:04d}"
            name, spouse = parse_node_label(rest)
            gender = "M" if sym == "◎" else "F"

            # 单调栈确定父节点
            while stack and stack[-1][0] >= raw_depth:
                stack.pop()

            parent_id = stack[-1][1] if stack else None
            depth = len(stack)
            stack.append((raw_depth, nid))

            nodes.append({
                "id": nid,
                "branchId": branch["id"],
                "name": name,
                "gender": gender,
                "spouse": spouse,
                "parentId": parent_id,
                "childrenIds": [],
                "depth": depth,
                "generation": None,
                "order": "",
                "bio": "",
                "treePage": pno,
                "tablePage": None,
            })

    # 建立 childrenIds 关系
    id_map = {n["id"]: n for n in nodes}
    for n in nodes:
        pid = n["parentId"]
        if pid and pid in id_map:
            id_map[pid]["childrenIds"].append(n["id"])

    return nodes


def detect_table_columns(page: fitz.Page):
    """动态识别当页世系表的列 X 边界（应对奇偶页左右平移与各册微调）"""
    d = page.get_text("dict")
    col_x = {}
    header_bottom = 135.0
    for b in d["blocks"]:
        if b["type"] != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                x0, y0, x1, y1 = s["bbox"]
                if not (40 <= x0 <= 540) or y0 > 165:
                    continue
                t = s["text"].replace(" ", "").strip()
                if "世系" in t:
                    col_x["gen"] = x0
                    header_bottom = max(header_bottom, y1)
                elif "上级名" in t:
                    col_x["parent"] = x0
                    header_bottom = max(header_bottom, y1)
                elif "谱名" in t:
                    col_x["name"] = x0
                    header_bottom = max(header_bottom, y1)
                elif "简介" in t:
                    col_x["bio"] = x0
                    header_bottom = max(header_bottom, y1)
    if "gen" not in col_x or "name" not in col_x or "bio" not in col_x:
        return None
    # 计算列分割阈值
    x_parent = col_x.get("parent", (col_x["gen"] + col_x["name"]) / 2)
    b1 = (col_x["gen"] + x_parent) / 2 - 2
    b2 = (x_parent + col_x["name"]) / 2 - 2
    b3 = (col_x["name"] + col_x["bio"]) / 2 - 15  # 谱名通常较短，简介起于 col_x['bio']-100 左右
    # 注意：简介表头“简    介”居中在简介列中间，所以简介文字实际起点大约在 col_x["name"] + 48 左右
    b3 = col_x["name"] + 45
    return header_bottom + 2, b1, b2, b3


def parse_branch_tables(doc: fitz.Document, branch: dict):
    """解析单个分支的世系表页码，返回记录列表"""
    p_start, p_end = branch["tablePages"]
    records = []

    for pno in range(p_start, p_end + 1):
        page = doc[pno - 1]
        cols = detect_table_columns(page)
        if not cols:
            continue
        header_bottom, b1, b2, b3 = cols

        d = page.get_text("dict")
        items = []
        for b in d["blocks"]:
            if b["type"] != 0:
                continue
            for l in b["lines"]:
                for s in l["spans"]:
                    x0, y0, x1, y1 = s["bbox"]
                    txt = s["text"]
                    if not (40 <= x0 <= 540) or y0 <= header_bottom or y0 > 780:
                        continue
                    if not txt.strip():
                        continue
                    # 跳过最底部纯页码
                    if y0 > 710 and re.match(r"^\d{1,3}$", txt.strip()):
                        continue
                    if x0 < b1:
                        col = "gen"
                    elif x0 < b2:
                        col = "parent"
                    elif x0 < b3:
                        col = "name"
                    else:
                        col = "bio"
                    items.append((y0, x0, col, txt))

        # 从列内容中定位每条记录的锚点（以 name 或 gen 的 Y 坐标聚类）
        # 先按 Y 排序
        items.sort(key=lambda it: (it[0], it[1]))
        name_anchors = [it for it in items if it[2] == "name"]
        # 同一人的谱名有时占两行（极少见），先合并 Y 差 < 10 且同在 name 列的 span
        merged_anchors = []
        for y0, x0, col, txt in name_anchors:
            if merged_anchors and abs(y0 - merged_anchors[-1][0]) < 12:
                merged_anchors[-1][1] += txt.strip()
            else:
                merged_anchors.append([y0, txt.strip()])

        if not merged_anchors:
            # 可能是上一条记录的跨页简介延续
            bio_tail = "".join(it[3].strip() for it in items if it[2] == "bio")
            if bio_tail and records:
                records[-1]["bio"] += bio_tail
            continue

        # 根据 name_anchors 的 Y 坐标把本页其它列分配给最近的记录
        # 每条记录的 Y 范围：[anchor_y - 18, next_anchor_y - 18)
        # 如果第一条 anchor 上方（> header_bottom 且 < first_y - 25）有孤立的 bio，则拼给上一页的最后一条记录
        first_y = merged_anchors[0][0]
        top_bio = [it[3].strip() for it in items if it[2] == "bio" and it[0] < first_y - 24]
        if top_bio and records:
            records[-1]["bio"] += "".join(top_bio)

        for idx, (ay, nm) in enumerate(merged_anchors):
            y_min = ay - 22
            y_max = merged_anchors[idx + 1][0] - 22 if idx + 1 < len(merged_anchors) else 9999
            gen_parts = []
            parent_parts = []
            bio_parts = []
            for y0, x0, col, txt in items:
                if y0 < y_min or y0 >= y_max:
                    continue
                if col == "gen":
                    gen_parts.append((y0, txt.strip()))
                elif col == "parent":
                    parent_parts.append((y0, txt.strip()))
                elif col == "bio":
                    bio_parts.append((y0, x0, txt.strip()))

            gen_parts.sort()
            parent_parts.sort()
            bio_parts.sort(key=lambda x: (round(x[0] / 4), x[1]))

            gen_str = "".join(t for _, t in gen_parts)
            gen_num = parse_cn_gen(gen_str)

            # parent 列上方是上级名，下方是子序（长子/次子/三子/子/长女等）
            parent_name = ""
            order_str = ""
            if len(parent_parts) >= 2:
                parent_name = parent_parts[0][1]
                order_str = "".join(t for _, t in parent_parts[1:])
            elif len(parent_parts) == 1:
                parent_name = parent_parts[0][1]

            bio_str = "".join(t for _, _, t in bio_parts)
            bio_str = re.sub(r"\s+", " ", bio_str).strip()

            records.append({
                "name": re.sub(r"\s+", "", nm),
                "generation": gen_num,
                "parentName": re.sub(r"\s+", "", parent_name),
                "order": order_str,
                "bio": bio_str,
                "tablePage": pno,
            })

    return records


def merge_tree_and_table(nodes: list[dict], records: list[dict]):
    """将世系表信息合并入吊线树节点，并推算全部节点的准确世代"""
    id_map = {n["id"]: n for n in nodes}

    # 构建索引: (parent_name, name) -> queue of node_ids; 以及 fallback name -> queue
    pair_idx: dict[tuple[str, str], list[str]] = defaultdict(list)
    name_idx: dict[str, list[str]] = defaultdict(list)
    for n in nodes:
        pname = id_map[n["parentId"]]["name"] if n["parentId"] and n["parentId"] in id_map else ""
        pair_idx[(pname, n["name"])].append(n["id"])
        name_idx[n["name"]].append(n["id"])

    matched_count = 0
    matched_ids = set()

    for rec in records:
        key = (rec["parentName"], rec["name"])
        target_id = None
        if pair_idx[key]:
            for cand in pair_idx[key]:
                if cand not in matched_ids:
                    target_id = cand
                    break
        if not target_id and rec["name"] in name_idx:
            # 次级匹配：如果名字唯一或尚未匹配，但优先找世代一致或未匹配的
            unmatched = [c for c in name_idx[rec["name"]] if c not in matched_ids]
            if len(unmatched) == 1:
                target_id = unmatched[0]
            elif len(unmatched) > 1 and rec["parentName"]:
                # 模糊匹配上级名（如简称/繁简）
                for c in unmatched:
                    pid = id_map[c]["parentId"]
                    pname = id_map[pid]["name"] if pid else ""
                    if rec["parentName"] in pname or pname in rec["parentName"]:
                        target_id = c
                        break
                if not target_id:
                    target_id = unmatched[0]

        if target_id:
            matched_ids.add(target_id)
            matched_count += 1
            nd = id_map[target_id]
            if rec["generation"] is not None:
                nd["generation"] = rec["generation"]
            if rec["order"]:
                nd["order"] = rec["order"]
            if rec["bio"]:
                nd["bio"] = rec["bio"]
            nd["tablePage"] = rec["tablePage"]

    # 用已匹配的 generation - depth 众数推算分支根节点世代
    offsets = Counter()
    for n in nodes:
        if n["generation"] is not None:
            offsets[n["generation"] - n["depth"]] += 1

    root_gen = offsets.most_common(1)[0][0] if offsets else None
    if root_gen is not None:
        for n in nodes:
            inferred = root_gen + n["depth"]
            # 如果表里没有，或表里明显识别异常，补上推算世代
            if n["generation"] is None:
                n["generation"] = inferred

    return matched_count, root_gen


def extract_vol1_articles(doc1: fitz.Document):
    """提取第一册文史篇、序言、源流、字辈与外迁文献"""
    # 基于先前目录排查，定义干净的篇章页码区间 (1-based)
    specs = [
        ("编委会与合谱说明", "vol1", 2, 2, "编委"),
        ("冀鲁豫陈氏族谱序", "vol1", 17, 23, "序言"),
        ("偃师陈氏宗卷原序（附译文）", "vol1", 24, 26, "序言"),
        ("重叙弁言（附译文）", "vol1", 27, 30, "序言"),
        ("三叙弁言（附译文）", "vol1", 31, 35, "序言"),
        ("五叙弁言", "vol1", 36, 37, "序言"),
        ("府店陈姓立祖碑记", "vol1", 39, 41, "碑记"),
        ("柏谷坞陈姓家族的由来", "vol1", 42, 43, "源流"),
        ("窑头陈氏家族的由来", "vol1", 44, 45, "源流"),
        ("偃师府店陈氏新制轴帐序", "vol1", 46, 49, "序言"),
        ("古城陈氏族长的接替", "vol1", 50, 51, "文史"),
        ("偃师古城陈氏归宗记（节选）", "vol1", 53, 56, "源流"),
        ("伯能公复陈东迁", "vol1", 57, 60, "源流"),
        ("父子接力寻溯源——偃师陈氏寻根建谱记", "vol1", 61, 63, "文史"),
        ("大汉王友谅公世系源流", "vol1", 65, 67, "源流"),
        ("福贵公支世系统一的说明", "vol1", 72, 72, "说明"),
        ("福贵公后裔陈氏字辈与辈序注释", "vol1", 73, 75, "字辈"),
        ("偃师陈氏家谱·外迁情况", "vol1", 76, 79, "外迁"),
    ]

    articles = []
    for idx, (title, _, p1, p2, category) in enumerate(specs, 1):
        paras = []
        for pno in range(p1, p2 + 1):
            page = doc1[pno - 1]
            lines = get_merged_lines(page, y_tol=3.0)
            page_lines = []
            for y0, x0, txt, _ in lines:
                s = txt.strip()
                if not s or re.match(r"^\d{1,3}$", s):
                    continue
                if s in ("文", "史", "篇", "目 录", "世 系 篇"):
                    continue
                page_lines.append(s)
            if page_lines:
                paras.append("\n".join(page_lines))
        articles.append({
            "id": f"art_{idx:02d}",
            "title": title,
            "category": category,
            "pages": f"1册 P{p1}" if p1 == p2 else f"1册 P{p1}–{p2}",
            "content": "\n\n".join(paras),
        })
    return articles


def extract_gallery_images(docs: dict[str, fitz.Document]):
    """从第一、三册渲染导出 15 张资料图片与源流总图到 data_private/gallery/"""
    specs = [
        ("img_01", "陈氏图腾", "资料图片", "vol1", 7, "1册 P1"),
        ("img_02", "义门陈牌匾", "资料图片", "vol1", 8, "1册 P2"),
        ("img_03", "汉王友谅公圣像", "资料图片", "vol1", 9, "1册 P3"),
        ("img_04", "祖茔酸枣树", "资料图片", "vol1", 10, "1册 P4"),
        ("img_05", "押枝陈庄家谱原件", "资料图片", "vol1", 11, "1册 P5"),
        ("img_06", "祖茔伯能公墓碑", "资料图片", "vol1", 12, "1册 P6"),
        ("img_07", "河南偃师府店陈氏指路碑", "资料图片", "vol1", 13, "1册 P7"),
        ("img_08", "河南偃师府店祠堂", "资料图片", "vol1", 14, "1册 P8"),
        ("img_09", "河南偃师古城祖茔墓园", "资料图片", "vol1", 15, "1册 P9"),
        ("img_10", "陈门家风家训", "资料图片", "vol1", 16, "1册 P10"),
        ("img_11", "汉王友谅裔冀鲁豫总分布图", "源流总图", "vol1", 69, "1册 P63"),
        ("img_12", "二世祖伯能公 2—7 世系图", "源流总图", "vol1", 70, "1册 P64"),
        ("img_13", "河南偃师福贵公后裔分布图", "源流总图", "vol1", 71, "1册 P65"),
        ("img_14", "一门 6—11 世系图", "源流总图", "vol1", 85, "1册 P79"),
        ("img_15", "二门 5—9 世系图", "源流总图", "vol3", 6, "3册 P6"),
    ]

    gallery_dir = OUT_DIR / "gallery"
    gallery_dir.mkdir(parents=True, exist_ok=True)
    gallery = []

    for gid, title, category, vol_key, pno, source in specs:
        page = docs[vol_key][pno - 1]
        r = page.rect
        # 裁掉极边缘中缝竖字，完整保留图片本体与图注说明
        clip = fitz.Rect(
            max(0, 44),
            max(0, 82),
            min(r.width, 566),
            min(r.height, 815),
        )
        pix = page.get_pixmap(dpi=150, clip=clip, alpha=False)
        out_file = gallery_dir / f"{gid}.jpg"
        pix.save(str(out_file), jpg_quality=82)
        gallery.append({
            "id": gid,
            "title": title,
            "category": category,
            "source": source,
        })

    return gallery


def build_origin_and_link_branches(all_persons: list[dict], branch_summaries: list[dict]):
    """正式入库 1-5 世先祖并将四门十二支全部挂接通顶，统一重算真实 depth"""
    origin_branch = {
        "id": "b00_origin",
        "men": "上源",
        "menLabel": "总源流（1–5世）",
        "name": "汉王友谅公至五世祖",
        "volNum": 1,
        "treePages": [65, 72],
        "tablePages": [65, 72],
        "expectedCount": 11,
        "parsedCount": 11,
        "minGen": 1,
        "maxGen": 5,
        "rootId": "anc_01_youliang",
        "upstreamAncestor": "江州义门陈 · 汉王陈友谅公一脉总干",
    }

    origin_nodes = [
        {
            "id": "anc_01_youliang",
            "branchId": "b00_origin",
            "name": "友谅",
            "gender": "M",
            "spouse": "",
            "parentId": None,
            "childrenIds": ["anc_02_boneng"],
            "depth": 0,
            "generation": 1,
            "order": "始祖",
            "bio": "大汉王陈友谅公，江州义门陈，冀鲁豫陈氏一世始祖。",
            "treePage": 65,
            "tablePage": 72,
        },
        {
            "id": "anc_02_boneng",
            "branchId": "b00_origin",
            "name": "伯能",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_01_youliang",
            "childrenIds": ["anc_03_fugui"],
            "depth": 1,
            "generation": 2,
            "order": "始迁祖",
            "bio": "二世始迁祖，自山西洪洞县南郊酸枣树村东迁；长子福广居冀鲁，次子福贵迁河南偃师。",
            "treePage": 70,
            "tablePage": 72,
        },
        {
            "id": "anc_03_fugui",
            "branchId": "b00_origin",
            "name": "福贵",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_02_boneng",
            "childrenIds": ["anc_04_gangqiang", "anc_04_jifa", "anc_04_youhong", "anc_04_shengzhen"],
            "depth": 2,
            "generation": 3,
            "order": "次子",
            "bio": "三世祖，偃师立祖，五十字辈第一位“坤”字。四子分立四门：长子刚强（一门）、次子纪法（二门）、三子友宏（三门）、四子胜振（四门）。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_04_gangqiang",
            "branchId": "b00_origin",
            "name": "刚强",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_03_fugui",
            "childrenIds": ["anc_05_aohui"],
            "depth": 3,
            "generation": 4,
            "order": "长子",
            "bio": "四世祖，偃师一门始祖。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_04_jifa",
            "branchId": "b00_origin",
            "name": "纪法",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_03_fugui",
            "childrenIds": ["anc_05_aozhe"],
            "depth": 3,
            "generation": 4,
            "order": "次子",
            "bio": "四世祖，偃师二门始祖。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_04_youhong",
            "branchId": "b00_origin",
            "name": "友宏",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_03_fugui",
            "childrenIds": ["anc_05_aoyong"],
            "depth": 3,
            "generation": 4,
            "order": "三子",
            "bio": "四世祖，偃师三门始祖。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_04_shengzhen",
            "branchId": "b00_origin",
            "name": "胜振",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_03_fugui",
            "childrenIds": ["anc_05_aofeng"],
            "depth": 3,
            "generation": 4,
            "order": "四子",
            "bio": "四世祖，偃师四门始祖。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_05_aohui",
            "branchId": "b00_origin",
            "name": "敖慧",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_04_gangqiang",
            "childrenIds": [],
            "depth": 4,
            "generation": 5,
            "order": "",
            "bio": "五世祖，一门（古城）先祖。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_05_aozhe",
            "branchId": "b00_origin",
            "name": "敖哲",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_04_jifa",
            "childrenIds": [],
            "depth": 4,
            "generation": 5,
            "order": "",
            "bio": "五世祖，二门（府店）先祖。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_05_aoyong",
            "branchId": "b00_origin",
            "name": "敖勇",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_04_youhong",
            "childrenIds": [],
            "depth": 4,
            "generation": 5,
            "order": "",
            "bio": "五世祖，三门先祖。",
            "treePage": 72,
            "tablePage": 72,
        },
        {
            "id": "anc_05_aofeng",
            "branchId": "b00_origin",
            "name": "敖峰",
            "gender": "M",
            "spouse": "",
            "parentId": "anc_04_shengzhen",
            "childrenIds": [],
            "depth": 4,
            "generation": 5,
            "order": "",
            "bio": "五世祖，四门先祖。",
            "treePage": 72,
            "tablePage": 72,
        },
    ]

    men_to_gen5 = {
        "一门": "anc_05_aohui",
        "二门": "anc_05_aozhe",
        "三门": "anc_05_aoyong",
        "四门": "anc_05_aofeng",
    }

    origin_map = {n["id"]: n for n in origin_nodes}
    person_map = {n["id"]: n for n in all_persons}
    drop_ids = set()

    for br in branch_summaries:
        root_id = br.get("rootId")
        if not root_id or root_id not in person_map:
            continue
        gen5_id = men_to_gen5.get(br["men"])
        if not gen5_id:
            continue
        gen5_node = origin_map[gen5_id]
        root_node = person_map[root_id]

        # 对（舜、禹、汤）公分支，原根节点就是 5世 敖慧，去重合并至 anc_05_aohui
        if br["id"] == "b05_shun_yu_tang" and root_node["name"] == "敖慧":
            if root_node["spouse"]:
                gen5_node["spouse"] = root_node["spouse"]
            if root_node["bio"]:
                gen5_node["bio"] = f"五世祖，一门（古城）先祖。{root_node['bio']}"
            if root_node["tablePage"]:
                gen5_node["tablePage"] = root_node["tablePage"]
            gen5_node["treePage"] = root_node["treePage"]
            for cid in root_node["childrenIds"]:
                if cid in person_map:
                    person_map[cid]["parentId"] = gen5_id
                if cid not in gen5_node["childrenIds"]:
                    gen5_node["childrenIds"].append(cid)
            drop_ids.add(root_id)
            br["rootId"] = gen5_id
            br["parsedCount"] = max(0, br["parsedCount"] - 1)
        else:
            root_node["parentId"] = gen5_id
            if root_id not in gen5_node["childrenIds"]:
                gen5_node["childrenIds"].append(root_id)

    merged_persons = origin_nodes + [p for p in all_persons if p["id"] not in drop_ids]
    merged_map = {p["id"]: p for p in merged_persons}

    # 从 1 世陈友谅公出发 BFS，重算全谱真实 depth
    queue = [("anc_01_youliang", 0)]
    visited = set()
    while queue:
        nid, d = queue.pop(0)
        if nid in visited or nid not in merged_map:
            continue
        visited.add(nid)
        merged_map[nid]["depth"] = d
        for cid in merged_map[nid]["childrenIds"]:
            queue.append((cid, d + 1))

    merged_branches = [origin_branch] + branch_summaries
    return merged_persons, merged_branches


def main():
    docs = {k: fitz.open(str(v)) for k, v in PDF_FILES.items()}
    all_persons = []
    branch_summaries = []

    print("开始解析三册 PDF 世系数据...\n")
    print(f"{'分支名':<28} {'原书':>5} {'解析树':>6} {'世系表':>6} {'匹配':>6} {'根世代':>6} {'孤立':>4}")
    print("-" * 74)

    for br in BRANCHES:
        doc = docs[br["vol"]]
        nodes = parse_branch_tree(doc, br)
        records = parse_branch_tables(doc, br)
        matched, root_gen = merge_tree_and_table(nodes, records)

        roots = [n for n in nodes if n["parentId"] is None]
        orphans = len(roots) - 1 if len(roots) > 1 else 0
        gens = [n["generation"] for n in nodes if n["generation"] is not None]
        min_g = min(gens) if gens else 0
        max_g = max(gens) if gens else 0

        print(f"{br['name']:<28} {br['expectedCount']:>5} {len(nodes):>6} {len(records):>6} {matched:>6} {str(root_gen):>6} {orphans:>4}")

        branch_summaries.append({
            "id": br["id"],
            "men": br["men"],
            "menLabel": br["menLabel"],
            "name": br["name"],
            "volNum": br["volNum"],
            "treePages": list(br["treePages"]),
            "tablePages": list(br["tablePages"]),
            "expectedCount": br["expectedCount"],
            "parsedCount": len(nodes),
            "minGen": min_g,
            "maxGen": max_g,
            "rootId": nodes[0]["id"] if nodes else None,
            "upstreamAncestor": br["upstreamAncestor"],
        })
        all_persons.extend(nodes)

    articles = extract_vol1_articles(docs["vol1"])
    gallery = extract_gallery_images(docs)
    all_persons, branch_summaries = build_origin_and_link_branches(all_persons, branch_summaries)

    data = {
        "meta": {
            "title": "江州义门陈 · 汉王友谅裔伯能公系冀鲁豫陈氏族谱（卷三·福贵公支）",
            "totalPersons": len(all_persons),
            "generationChars": GENERATION_CHARS,
            "generationStart": 3,  # 三世福贵公起为“坤”字
            "bookPublishedAt": "2026年10月（丙午金秋）",
            "updatedAt": date.today().isoformat(),
        },
        "branches": branch_summaries,
        "persons": all_persons,
        "articles": articles,
        "gallery": gallery,
    }

    out_path = OUT_DIR / "genealogy.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

    print("-" * 74)
    print(f"总解析人数: {len(all_persons)}（原书总计参考: {sum(b['expectedCount'] for b in BRANCHES)}）")
    print(f"文史篇提取: {len(articles)} 篇")
    print(f"明文 JSON 已保存: {out_path} ({out_path.stat().st_size / 1024 / 1024:.2f} MB)")


if __name__ == "__main__":
    main()
