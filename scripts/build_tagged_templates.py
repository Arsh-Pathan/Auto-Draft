"""
Build tagged working copies of all 7 official DPCOE AI & ML Club DOCX templates
for native template injection via `docx-templates`.

- NEVER modifies files in templates/*.docx (originals remain byte-for-byte intact).
- Writes tagged copies to templates/tagged/*.docx.
- Uses pure surgical XML string manipulation on word/document.xml ONLY
  (never ElementTree.tostring on the root doc), preserving 100% of namespaces,
  mc:Ignorable, styles.xml, numbering.xml, settings.xml, fontTable.xml, media/*,
  margins, spacing, font sizes, and signature blocks verbatim.
"""

import os
import re
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, "templates")
OUT_DIR = os.path.join(SRC_DIR, "tagged")
os.makedirs(OUT_DIR, exist_ok=True)


def get_p_text(p_xml: str) -> str:
    return "".join(re.findall(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>", p_xml, flags=re.S))


def extract_ppr(p_xml: str) -> str:
    m = re.search(r"<w:pPr\b.*?</w:pPr>", p_xml, flags=re.S)
    return m.group(0) if m else ""


def extract_rpr_list(p_xml: str) -> list[str]:
    runs = re.findall(r"<w:r\b.*?</w:r>", p_xml, flags=re.S)
    rprs = []
    for r in runs:
        m = re.search(r"<w:rPr\b.*?</w:rPr>", r, flags=re.S)
        rprs.append(m.group(0) if m else "")
    return rprs


def make_run(rpr: str, text: str) -> str:
    return f'<w:r>{rpr}<w:t xml:space="preserve">{text}</w:t></w:r>'


def rebuild_p(p_xml: str, runs: list[tuple[str, str]]) -> str:
    """Keep original <w:p ...> opening tag and <w:pPr> verbatim, replace runs."""
    m_open = re.match(r"<w:p\b[^>]*>", p_xml)
    p_open = m_open.group(0) if m_open else "<w:p>"
    ppr = extract_ppr(p_xml)
    inner = "".join(make_run(rpr, txt) for rpr, txt in runs)
    return f"{p_open}{ppr}{inner}</w:p>"


def replace_p_single_run(p_xml: str, new_text: str, run_index: int = 0) -> str:
    rprs = extract_rpr_list(p_xml)
    rpr = rprs[run_index] if run_index < len(rprs) else (rprs[0] if rprs else "")
    return rebuild_p(p_xml, [(rpr, new_text)])


def replace_p_label_value(p_xml: str, label_html: str, value_text: str) -> str:
    rprs = extract_rpr_list(p_xml)
    rpr0 = rprs[0] if len(rprs) > 0 else ""
    rpr1 = rprs[1] if len(rprs) > 1 else rpr0
    return rebuild_p(p_xml, [(rpr0, label_html), (rpr1, value_text)])


def iter_paragraphs_in_xml(xml: str):
    """Yield (start, end, p_xml) for non-nested <w:p> elements (leaf paragraphs)."""
    for m in re.finditer(r"<w:p(?=[\s>/])[^>]*>(?:(?!</w:p>).)*?</w:p>", xml, flags=re.S):
        yield m.start(), m.end(), m.group(0)


def find_top_level(body: str):
    items = []
    pos = 0
    while pos < len(body):
        m = re.search(r"<w:(p|tbl)(?=[\s>/])", body[pos:])
        if not m:
            break
        start = pos + m.start()
        tag = m.group(1)
        depth = 0
        end = -1
        for tm in re.finditer(rf"<(/?)w:{tag}(?=[\s>/])[^>]*?(/?)>", body[start:]):
            is_close = tm.group(1) == "/"
            is_self = tm.group(2) == "/"
            if is_self:
                if depth == 0:
                    end = start + tm.end()
                    break
            elif not is_close:
                depth += 1
            else:
                depth -= 1
                if depth == 0:
                    end = start + tm.end()
                    break
        if end == -1:
            break
        items.append((tag, start, end, body[start:end]))
        pos = end
    return items


def replace_text_in_matching_p(xml: str, needle: str, replacer, count: int = 1) -> str:
    """Find leaf <w:p> whose concatenated text contains `needle`, replace using `replacer(p_xml)`."""
    done = 0
    out = []
    last = 0
    for s, e, p_xml in iter_paragraphs_in_xml(xml):
        txt = get_p_text(p_xml)
        if needle in txt and (count == 0 or done < count):
            out.append(xml[last:s])
            out.append(replacer(p_xml))
            last = e
            done += 1
    out.append(xml[last:])
    assert done >= 1, f"Did not find paragraph containing: {needle!r}"
    return "".join(out)


def replace_top_level_span(body: str, start_idx: int, end_idx_inclusive: int, replacement: str) -> str:
    items = find_top_level(body)
    s = items[start_idx][1]
    e = items[end_idx_inclusive][2]
    return body[:s] + replacement + body[e:]


def build_tr_with_texts(tr_xml: str, cell_texts: list[str]) -> str:
    """Clone a <w:tr> row's exact XML/formatting, replacing each cell's first <w:p> text."""
    tcs = list(re.finditer(r"<w:tc\b.*?</w:tc>", tr_xml, flags=re.S))
    assert len(tcs) == len(cell_texts), f"Expected {len(cell_texts)} cells, got {len(tcs)}"
    parts = []
    last = 0
    for tc_m, new_txt in zip(tcs, cell_texts):
        parts.append(tr_xml[last:tc_m.start()])
        tc_xml = tc_m.group(0)
        p_m = re.search(r"<w:p(?=[\s>/])[^>]*>.*?</w:p>", tc_xml, flags=re.S)
        assert p_m is not None
        new_p = replace_p_single_run(p_m.group(0), new_txt)
        parts.append(tc_xml[:p_m.start()] + new_p + tc_xml[p_m.end():])
        last = tc_m.end()
    parts.append(tr_xml[last:])
    return "".join(parts)


def replace_table_rows_loop(
    tbl_xml: str,
    row_start: int,
    row_end_inclusive: int,
    loop_var: str,
    loop_expr: str,
    cell_texts: list[str],
) -> str:
    """
    Create a vertical docx-templates table-row loop using 3 <w:tr> rows:
      Row 1: {{FOR loop_var IN loop_expr}} (in cell 0, empty remaining cells)
      Row 2: data row with cell_texts (exact template styling preserved)
      Row 3: {{END-FOR loop_var}} (in cell 0, empty remaining cells)
    docx-templates strips the marker rows and repeats Row 2 vertically.
    (Putting FOR and END-FOR on the SAME row creates a horizontal column loop!)
    """
    trs = list(re.finditer(r"<w:tr\b.*?</w:tr>", tbl_xml, flags=re.S))
    first_tr = trs[row_start].group(0)
    span_start = trs[row_start].start()
    span_end = trs[row_end_inclusive].end()

    empty_rest = [""] * (len(cell_texts) - 1)
    for_tr = build_tr_with_texts(first_tr, [f"{{{{FOR {loop_var} IN {loop_expr}}}}}", *empty_rest])
    data_tr = build_tr_with_texts(first_tr, cell_texts)
    end_tr = build_tr_with_texts(first_tr, [f"{{{{END-FOR {loop_var}}}}}", *empty_rest])

    return tbl_xml[:span_start] + for_tr + data_tr + end_tr + tbl_xml[span_end:]


def replace_cell_text(tbl_xml: str, row_idx: int, col_idx: int, new_txt: str, p_idx: int = 0) -> str:
    trs = list(re.finditer(r"<w:tr\b.*?</w:tr>", tbl_xml, flags=re.S))
    tr_m = trs[row_idx]
    tr_xml = tr_m.group(0)
    tcs = list(re.finditer(r"<w:tc\b.*?</w:tc>", tr_xml, flags=re.S))
    tc_m = tcs[col_idx]
    tc_xml = tc_m.group(0)
    ps = list(re.finditer(r"<w:p(?=[\s>/])[^>]*>.*?</w:p>", tc_xml, flags=re.S))
    assert ps, "No <w:p> inside table cell"
    p_m = ps[p_idx]
    new_p = replace_p_single_run(p_m.group(0), new_txt)
    new_tc = tc_xml[:p_m.start()] + new_p + tc_xml[p_m.end():]
    new_tr = tr_xml[:tc_m.start()] + new_tc + tr_xml[tc_m.end():]
    return tbl_xml[:tr_m.start()] + new_tr + tbl_xml[tr_m.end():]


def make_loop_marker_p(ref_p_xml: str, marker: str) -> str:
    """Create a minimal paragraph carrying the loop marker (no bullet numPr)."""
    # Strip numPr from pPr so the marker itself never prints a stray bullet
    ppr = extract_ppr(ref_p_xml)
    ppr = re.sub(r"<w:numPr\b.*?</w:numPr>", "", ppr, flags=re.S)
    # Minimal spacing so Word/docx-templates strips empty loop paragraph cleanly
    rprs = extract_rpr_list(ref_p_xml)
    rpr = rprs[0] if rprs else ""
    return f'<w:p>{ppr}{make_run(rpr, marker)}</w:p>'


def pin_signature_table_to_bottom(xml: str) -> str:
    """
    Replace hardcoded empty spacer paragraphs before the final signature <w:tbl>
    with a single breathing-room spacer and pin the signature table to the bottom
    margin of its page via native OOXML <w:tblpPr>.

    Behavior in Microsoft Word:
    - If content ends with space left on the page -> signatures sit flush at the bottom.
    - If content fills the page down to the bottom margin -> Word moves the table's
      anchor onto the next page and renders the signatures flush at the bottom there.
    """
    m_body = re.search(r"(<w:body\b[^>]*>)(.*)(</w:body>)", xml, flags=re.S)
    assert m_body is not None, "Missing <w:body>"
    body = m_body.group(2)

    items = find_top_level(body)
    tbl_indices = [i for i, it in enumerate(items) if it[0] == "tbl"]
    assert tbl_indices, "No tables found for signature pinning"
    sig_idx = tbl_indices[-1]
    _, sig_start, sig_end, sig_tbl = items[sig_idx]
    assert "advisorName" in get_p_text(sig_tbl) or "Club Advisor" in get_p_text(sig_tbl), (
        "Last table does not appear to be a signature block"
    )

    # Remove all trailing empty <w:p> spacer paragraphs immediately before the signature table
    first_empty = sig_idx
    while first_empty > 0 and items[first_empty - 1][0] == "p":
        txt = get_p_text(items[first_empty - 1][3]).strip()
        if txt == "":
            first_empty -= 1
        else:
            break

    # Inject <w:tblpPr> + <w:tblOverlap> in OOXML schema order right after <w:tblStyle .../>
    tblp_xml = (
        '<w:tblpPr w:leftFromText="0" w:rightFromText="0" w:topFromText="180" '
        'w:bottomFromText="0" w:vertAnchor="margin" w:horzAnchor="margin" '
        'w:tblpXSpec="center" w:tblpYSpec="bottom"/>'
        '<w:tblOverlap w:val="never"/>'
    )
    if "<w:tblpPr" not in sig_tbl:
        if re.search(r"<w:tblStyle\b[^>]*/>", sig_tbl):
            sig_tbl = re.sub(
                r"(<w:tblStyle\b[^>]*/>)",
                r"\1" + tblp_xml,
                sig_tbl,
                count=1,
            )
        else:
            sig_tbl = sig_tbl.replace("<w:tblPr>", "<w:tblPr>" + tblp_xml, 1)

    # Ensure a single empty <w:p> exists right after the signature table before <w:sectPr>
    after = body[sig_end:]
    if not re.match(r"\s*<w:p\b", after):
        after = '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>' + after

    cut_start = items[first_empty][1]
    new_body = body[:cut_start] + sig_tbl + after
    return xml[: m_body.start(2)] + new_body + xml[m_body.end(2) :]


def tag_masthead(xml: str) -> str:
    xml = replace_text_in_matching_p(
        xml,
        "SEM-II",
        lambda p: replace_p_single_run(p, "{{headerAySem}}"),
    )
    xml = replace_text_in_matching_p(
        xml,
        "Date: __/__/__",
        lambda p: replace_p_single_run(p, "Date: {{headerDate}}"),
    )
    return xml


def tag_application(xml: str) -> str:
    xml = tag_masthead(xml)
    xml = replace_text_in_matching_p(xml, "[Recipient Designation", lambda p: replace_p_single_run(p, "{{recipientDesignation}}"))
    xml = replace_text_in_matching_p(xml, "[Institution / Organization Name]", lambda p: replace_p_single_run(p, "{{institutionName}}"))
    xml = replace_text_in_matching_p(xml, "[City, State]", lambda p: replace_p_single_run(p, "{{cityState}}"))
    xml = replace_text_in_matching_p(xml, "[Brief Subject of the Application", lambda p: replace_p_label_value(p, "Subject: ", "{{subject}}"))
    xml = replace_text_in_matching_p(xml, "Respected Sir/Madam,", lambda p: replace_p_single_run(p, "{{salutation}}"))
    xml = replace_text_in_matching_p(xml, "I am writing on behalf of", lambda p: replace_p_single_run(p, "{{openingParagraph}}"))
    xml = replace_text_in_matching_p(xml, "The key objectives and details", lambda p: replace_p_single_run(p, "{{detailsIntro}}"))
    xml = replace_text_in_matching_p(xml, "Target Audience:", lambda p: replace_p_label_value(p, "Target Audience: ", "{{targetAudience}}"))
    xml = replace_text_in_matching_p(xml, "Expected Attendance:", lambda p: replace_p_label_value(p, "Expected Attendance: ", "{{expectedAttendance}}"))
    xml = replace_text_in_matching_p(xml, "Venue:", lambda p: replace_p_label_value(p, "Venue: ", "{{venue}}"))
    xml = replace_text_in_matching_p(xml, "Estimated Budget:", lambda p: replace_p_label_value(p, "Estimated Budget: ", "{{estimatedBudget}}"))
    xml = replace_text_in_matching_p(xml, "We kindly request you to grant", lambda p: replace_p_single_run(p, "{{closingParagraph}}"))
    xml = replace_text_in_matching_p(xml, "[Applicant Name / Coordinator Name]", lambda p: replace_p_single_run(p, "{{applicantName}}"))
    xml = replace_text_in_matching_p(xml, "[Designation / Role", lambda p: replace_p_single_run(p, "{{applicantDesignation}}"))
    xml = replace_text_in_matching_p(xml, "[Department / Organization Name]", lambda p: replace_p_single_run(p, "{{applicantDepartment}}"))
    return xml


def tag_budget(xml: str) -> str:
    xml = tag_masthead(xml)
    xml = replace_text_in_matching_p(xml, "This document provides an itemized account", lambda p: replace_p_single_run(p, "{{executiveSummary}}"))
    # Replace expense breakdown table (2nd table in body)
    m_body = re.search(r"(<w:body\b[^>]*>)(.*)(</w:body>)", xml, flags=re.S)
    body = m_body.group(2)
    items = find_top_level(body)
    tbls = [(i, it) for i, it in enumerate(items) if it[0] == "tbl"]
    # tbls[0] = masthead, tbls[1] = expense table, tbls[2] = signatures
    _, (_, bs, be, b_tbl) = tbls[1]
    b_tbl = replace_table_rows_loop(
        b_tbl,
        1,
        5,
        "item",
        "items",
        [
            "{{$item.sr}}",
            "{{$item.description}}",
            "{{$item.utilizationFormatted}}",
            "{{$item.receiptLink}}",
        ],
    )
    b_tbl = replace_cell_text(b_tbl, -1, 1, "₹ {{totalExpenditureFormatted}}")
    body = body[:bs] + b_tbl + body[be:]
    xml = xml[:m_body.start(2)] + body + xml[m_body.end(2):]

    xml = replace_text_in_matching_p(xml, "Digital Receipts Folder:", lambda p: replace_p_label_value(p, "Digital Receipts Folder: ", "{{digitalReceiptsFolder}}"))
    xml = replace_text_in_matching_p(xml, "Verification Status:", lambda p: replace_p_label_value(p, "Verification Status: ", "{{verificationStatus}}"))
    xml = replace_text_in_matching_p(xml, "Participant Reach:", lambda p: replace_p_label_value(p, "Participant Reach: ", "{{participantReach}}"))
    xml = replace_text_in_matching_p(xml, "Financial Efficiency:", lambda p: replace_p_label_value(p, "Financial Efficiency: ", "{{financialEfficiency}}"))
    xml = replace_text_in_matching_p(xml, "Project Deliverables:", lambda p: replace_p_label_value(p, "Project Deliverables: ", "{{projectDeliverables}}"))
    xml = replace_text_in_matching_p(xml, "Prof. Yugashree Pawar", lambda p: replace_p_single_run(p, "{{advisorName}}"))
    xml = replace_text_in_matching_p(xml, "Dr. Vishvas Kalunge", lambda p: replace_p_single_run(p, "{{sdpHeadName}}"))
    return xml


def tag_closing_meeting(xml: str) -> str:
    xml = tag_masthead(xml)
    xml = replace_text_in_matching_p(xml, "Date of Meeting:", lambda p: replace_p_label_value(p, "Date of Meeting: ", "{{dateOfMeeting}}"))
    xml = replace_text_in_matching_p(xml, "Event Title:", lambda p: replace_p_label_value(p, "Event Title: ", "{{eventTitle}}"))
    xml = replace_text_in_matching_p(xml, "Organized By:", lambda p: replace_p_label_value(p, "Organized By: ", "{{organizedBy}}"))
    xml = replace_text_in_matching_p(xml, "Event Date(s):", lambda p: replace_p_label_value(p, "Event Date(s): ", "{{eventDates}}"))
    xml = replace_text_in_matching_p(xml, "Venue / Platform:", lambda p: replace_p_label_value(p, "Venue / Platform: ", "{{venue}}"))
    xml = replace_text_in_matching_p(xml, "Faculty Coordinator(s):", lambda p: replace_p_label_value(p, "Faculty Coordinator(s): ", "{{facultyCoordinators}}"))
    xml = replace_text_in_matching_p(xml, "Student Coordinator(s):", lambda p: replace_p_label_value(p, "Student Coordinator(s): ", "{{studentCoordinators}}"))
    xml = replace_text_in_matching_p(xml, "Target Audience / Domain:", lambda p: replace_p_label_value(p, "Target Audience / Domain: ", "{{targetAudience}}"))
    xml = replace_text_in_matching_p(xml, "[Provide a detailed summary", lambda p: replace_p_single_run(p, "{{briefDescription}}"))
    xml = replace_text_in_matching_p(xml, "Starting Time of Event:", lambda p: replace_p_single_run(p, "Starting Time of Event: {{startTime}}"))
    xml = replace_text_in_matching_p(xml, "End Time of Event:", lambda p: replace_p_single_run(p, "End Time of Event: {{endTime}}"))
    xml = replace_text_in_matching_p(xml, "Total Duration of Event:", lambda p: replace_p_single_run(p, "Total Duration of Event: {{totalDuration}}"))
    xml = replace_text_in_matching_p(xml, "Number of participants:", lambda p: replace_p_single_run(p, "Number of participants: {{numberOfParticipants}}"))
    xml = replace_text_in_matching_p(xml, "[Describe key challenges", lambda p: replace_p_single_run(p, "{{challengesText}}"))
    xml = replace_text_in_matching_p(xml, "[List recommendations and feedback", lambda p: replace_p_single_run(p, "{{teamSuggestionsText}}"))
    xml = replace_text_in_matching_p(xml, "[Include key feedback", lambda p: replace_p_single_run(p, "{{managementSuggestionsText}}"))

    # Attendance table loop (row 1..5 -> single loop row)
    m_body = re.search(r"(<w:body\b[^>]*>)(.*)(</w:body>)", xml, flags=re.S)
    body = m_body.group(2)
    items = find_top_level(body)
    tbls = [(i, it) for i, it in enumerate(items) if it[0] == "tbl"]
    _, (_, as_, ae, a_tbl) = tbls[1]
    a_tbl = replace_table_rows_loop(
        a_tbl,
        1,
        5,
        "att",
        "attendance",
        [
            "{{$att.sr}}",
            "{{$att.name}}",
            "{{$att.designation}}",
            "",
        ],
    )
    body = body[:as_] + a_tbl + body[ae:]
    xml = xml[:m_body.start(2)] + body + xml[m_body.end(2):]
    return xml


def tag_feedback(xml: str) -> str:
    xml = tag_masthead(xml)
    xml = replace_text_in_matching_p(xml, "[Title of feedback form]", lambda p: replace_p_single_run(p, "{{formTitle}}"))

    m_body = re.search(r"(<w:body\b[^>]*>)(.*)(</w:body>)", xml, flags=re.S)
    body = m_body.group(2)
    items = find_top_level(body)
    tbls = [(i, it) for i, it in enumerate(items) if it[0] == "tbl"]
    _, (_, fs, fe, f_tbl) = tbls[1]
    f_tbl = replace_table_rows_loop(
        f_tbl,
        1,
        5,
        "row",
        "criteria",
        [
            "{{$row.sr}}",
            "{{$row.label}}",
            "{{$row.c1 ? '✓' : '•'}}",
            "{{$row.c2 ? '✓' : '•'}}",
            "{{$row.c3 ? '✓' : '•'}}",
            "{{$row.c4 ? '✓' : '•'}}",
            "{{$row.c5 ? '✓' : '•'}}",
        ],
    )
    # Strip <w:numPr> from the 5 rating cells so Word doesn't prepend an extra bullet dot next to ✓ or •
    f_trs = list(re.finditer(r"<w:tr\b.*?</w:tr>", f_tbl, flags=re.S))
    data_tr_m = f_trs[2]  # row 0 = header, row 1 = FOR, row 2 = data, row 3 = END-FOR
    data_tr_xml = data_tr_m.group(0)
    tcs = list(re.finditer(r"<w:tc\b.*?</w:tc>", data_tr_xml, flags=re.S))
    tc_parts = []
    tc_last = 0
    for idx_tc, tc_m in enumerate(tcs):
        tc_parts.append(data_tr_xml[tc_last:tc_m.start()])
        tc_xml = tc_m.group(0)
        if idx_tc >= 2:
            tc_xml = re.sub(r"<w:numPr\b.*?</w:numPr>", "", tc_xml, flags=re.S)
        tc_parts.append(tc_xml)
        tc_last = tc_m.end()
    tc_parts.append(data_tr_xml[tc_last:])
    f_tbl = f_tbl[:data_tr_m.start()] + "".join(tc_parts) + f_tbl[data_tr_m.end():]
    body = body[:fs] + f_tbl + body[fe:]
    xml = xml[:m_body.start(2)] + body + xml[m_body.end(2):]

    xml = replace_text_in_matching_p(xml, "Please share any additional feedback", lambda p: replace_p_single_run(p, "{{commentsPrompt}}"))
    # Replace the 3 underline paragraphs sequentially
    for idx in (1, 2, 3):
        xml = replace_text_in_matching_p(
            xml,
            "_________________________________________________________________________________",
            lambda p, i=idx: replace_p_single_run(p, f"{{{{commentsLine{i}}}}}"),
            count=1,
        )
    return xml


def tag_notice(xml: str) -> str:
    xml = tag_masthead(xml)
    xml = replace_text_in_matching_p(xml, "[Insert Date]", lambda p: replace_p_label_value(p, "Date: ", "{{noticeDate}}"))
    xml = replace_text_in_matching_p(xml, "[Insert Audience]", lambda p: replace_p_label_value(p, "To: ", "{{audience}}"))
    xml = replace_text_in_matching_p(xml, "[Insert Subject]", lambda p: replace_p_label_value(p, "Subject: ", "{{subject}}"))

    # Replace body paragraph with a real paragraph loop (avoids <w:br/> justification stretch)
    # and trim excessive trailing empty spacer paragraphs so typical 2-3 paragraph notices stay on page 1.
    m_body = re.search(r"(<w:body\b[^>]*>)(.*)(</w:body>)", xml, flags=re.S)
    body = m_body.group(2)
    items = find_top_level(body)
    b_idx = next(i for i, it in enumerate(items) if it[0] == "p" and "[This is to inform all students" in get_p_text(it[3]))
    sig_tbl_idx = next(i for i, it in enumerate(items) if it[0] == "tbl" and "Club Advisor" in get_p_text(it[3]))
    ref_p = items[b_idx][3]
    # Add comfortable spacing after each generated paragraph
    ref_p_spaced = ref_p
    if "<w:spacing" not in extract_ppr(ref_p_spaced):
        ref_p_spaced = ref_p_spaced.replace("<w:pPr>", '<w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/>', 1)
    body_loop = (
        make_loop_marker_p(ref_p, "{{FOR para IN bodyParagraphs}}")
        + replace_p_single_run(ref_p_spaced, "{{$para}}")
        + make_loop_marker_p(ref_p, "{{END-FOR para}}")
    )
    # Keep 8 spacer paragraphs before signature table (was 16) so 1-3 paragraphs fit cleanly on 1 page
    spacers = [it[3] for it in items[b_idx + 1 : sig_tbl_idx]]
    kept_spacers = "".join(spacers[:8])
    body = replace_top_level_span(body, b_idx, sig_tbl_idx - 1, body_loop + kept_spacers)
    xml = xml[:m_body.start(2)] + body + xml[m_body.end(2):]

    xml = replace_text_in_matching_p(xml, "Prof. Yugashree Pawar", lambda p: replace_p_single_run(p, "{{advisorName}}"))
    xml = replace_text_in_matching_p(xml, "Dr. Vishvas Kalunge", lambda p: replace_p_single_run(p, "{{sdpHeadName}}"))
    xml = replace_text_in_matching_p(xml, "Dr. Abhijit Dandavate", lambda p: replace_p_single_run(p, "{{principalName}}"))
    return xml


def tag_project_proposal(xml: str) -> str:
    xml = tag_masthead(xml)
    xml = replace_text_in_matching_p(xml, "This document serves as a formal technical", lambda p: replace_p_single_run(p, "{{overview}}"))
    xml = replace_text_in_matching_p(xml, "Project Title:", lambda p: replace_p_label_value(p, "Project Title: ", "{{projectTitle}}"))
    xml = replace_text_in_matching_p(xml, "Track / Domain:", lambda p: replace_p_label_value(p, "Track / Domain: ", "{{trackDomain}}"))
    xml = replace_text_in_matching_p(xml, "Technical Lead(s):", lambda p: replace_p_label_value(p, "Technical Lead(s): ", "{{technicalLeads}}"))
    xml = replace_text_in_matching_p(xml, "Core Team Members:", lambda p: replace_p_label_value(p, "Core Team Members: ", "{{coreTeamMembers}}"))
    xml = replace_text_in_matching_p(xml, "Proposed Duration:", lambda p: replace_p_label_value(p, "Proposed Duration: ", "{{proposedDuration}}"))
    xml = replace_text_in_matching_p(xml, "Faculty Mentor / Guide:", lambda p: replace_p_label_value(p, "Faculty Mentor / Guide: ", "{{facultyMentor}}"))
    xml = replace_text_in_matching_p(xml, "Concept Idea:", lambda p: replace_p_label_value(p, "Concept Idea: ", "{{conceptIdea}}"))
    xml = replace_text_in_matching_p(xml, "Problem Statement &amp; Novelty:", lambda p: replace_p_label_value(p, "Problem Statement &amp; Novelty: ", "{{problemStatementNovelty}}"))
    xml = replace_text_in_matching_p(xml, "Hardware / Microcontrollers:", lambda p: replace_p_label_value(p, "Hardware / Microcontrollers: ", "{{hardwareMicrocontrollers}}"))
    xml = replace_text_in_matching_p(xml, "Software / Frameworks:", lambda p: replace_p_label_value(p, "Software / Frameworks: ", "{{softwareFrameworks}}"))
    xml = replace_text_in_matching_p(xml, "Compute &amp; Services:", lambda p: replace_p_label_value(p, "Compute &amp; Services: ", "{{computeServices}}"))

    # Budget table loop (tbls[1], rows 1..3)
    m_body = re.search(r"(<w:body\b[^>]*>)(.*)(</w:body>)", xml, flags=re.S)
    body = m_body.group(2)
    items = find_top_level(body)
    tbls = [(i, it) for i, it in enumerate(items) if it[0] == "tbl"]
    _, (_, bs, be, b_tbl) = tbls[1]
    b_tbl = replace_table_rows_loop(
        b_tbl,
        1,
        3,
        "b",
        "budgetItems",
        [
            "{{$b.description}}",
            "{{$b.quantity}}",
            "{{$b.unitCost}}",
            "{{$b.totalCost}}",
        ],
    )
    b_tbl = replace_cell_text(b_tbl, -1, 2, "{{totalFinancialRequest}}")
    body = body[:bs] + b_tbl + body[be:]

    # Re-scan to collapse milestone Phase 1..4 into a paragraph loop
    items = find_top_level(body)
    p1_idx = next(i for i, it in enumerate(items) if it[0] == "p" and "Day 1–7 (Phase 1)" in get_p_text(it[3]))
    p4_idx = next(i for i, it in enumerate(items) if it[0] == "p" and "Day 26–30 (Phase 4)" in get_p_text(it[3]))
    ref_p = items[p1_idx][3]
    loop_block = (
        make_loop_marker_p(ref_p, "{{FOR m IN milestones}}")
        + replace_p_label_value(ref_p, "{{$m.phase}}: ", "{{$m.description}}")
        + make_loop_marker_p(ref_p, "{{END-FOR m}}")
    )
    body = replace_top_level_span(body, p1_idx, p4_idx, loop_block)

    xml = xml[:m_body.start(2)] + body + xml[m_body.end(2):]

    xml = replace_text_in_matching_p(xml, "Hardware / Software Sourcing Strategy:", lambda p: replace_p_label_value(p, "Hardware / Software Sourcing Strategy: ", "{{sourcingStrategy}}"))
    xml = replace_text_in_matching_p(xml, "Laboratory Access &amp; Service Requests:", lambda p: replace_p_label_value(p, "Laboratory Access &amp; Service Requests: ", "{{labAccessRequests}}"))
    xml = replace_text_in_matching_p(xml, "30-Day Sprint Commitment", lambda p: replace_p_label_value(p, "30-Day Sprint Commitment &amp; Vetting Protocol: ", "{{sprintCommitment}}"))
    xml = replace_text_in_matching_p(xml, "System Architecture Diagram:", lambda p: replace_p_label_value(p, "System Architecture Diagram: ", "{{architectureDiagramNote}}"))
    xml = replace_text_in_matching_p(xml, "Circuit Schematic &amp; Wiring Diagram:", lambda p: replace_p_label_value(p, "Circuit Schematic &amp; Wiring Diagram: ", "{{circuitSchematicNote}}"))
    xml = replace_text_in_matching_p(xml, "Physical Prototype / CAD Visuals:", lambda p: replace_p_label_value(p, "Physical Prototype / CAD Visuals: ", "{{prototypeVisualsNote}}"))
    # Strip orphan unclosed HYPERLINK field code left at end of "6. References & External Resources" heading
    # in the official template (its matching fldChar end sat inside the first bullet we replace below).
    xml = re.sub(
        r'<w:r\b[^>]*><w:fldChar w:fldCharType="begin"/><w:instrText[^>]*>\s*HYPERLINK\s+[^<]*</w:instrText><w:fldChar w:fldCharType="separate"/></w:r>',
        "",
        xml,
    )
    xml = replace_text_in_matching_p(xml, "System Architecture &amp; Visual Blueprints:", lambda p: replace_p_label_value(p, "System Architecture &amp; Visual Blueprints: ", "{{architectureBlueprintsLink}}"))
    xml = replace_text_in_matching_p(xml, "Demonstration &amp; Proof-of-Concept Videos:", lambda p: replace_p_label_value(p, "Demonstration &amp; Proof-of-Concept Videos: ", "{{demoVideoLink}}"))
    xml = replace_text_in_matching_p(xml, "Academic Papers &amp; Technical Literature:", lambda p: replace_p_label_value(p, "Academic Papers &amp; Technical Literature: ", "{{academicPapersLink}}"))
    xml = replace_text_in_matching_p(xml, "Software Libraries &amp; Datasheets:", lambda p: replace_p_label_value(p, "Software Libraries &amp; Datasheets: ", "{{librariesDatasheetsLink}}"))
    xml = replace_text_in_matching_p(xml, "In conclusion, this project proposal", lambda p: replace_p_single_run(p, "{{conclusion}}"))
    xml = replace_text_in_matching_p(xml, "Mr. Arsh Pathan", lambda p: replace_p_single_run(p, "{{technicalLeadName}}"))
    xml = replace_text_in_matching_p(xml, "Prof. Yugashree Pawar", lambda p: replace_p_single_run(p, "{{advisorName}}"))
    xml = replace_text_in_matching_p(xml, "Dr. Vishvas Kalunge", lambda p: replace_p_single_run(p, "{{sdpHeadName}}"))
    return xml


def tag_report(xml: str) -> str:
    xml = tag_masthead(xml)
    xml = replace_text_in_matching_p(xml, "Activity / Event Title:", lambda p: replace_p_label_value(p, "Activity / Event Title: ", "{{activityTitle}}"))
    xml = replace_text_in_matching_p(xml, "Organizing Body / Committee:", lambda p: replace_p_label_value(p, "Organizing Body / Committee: ", "{{organizingBody}}"))
    xml = replace_text_in_matching_p(xml, "Date &amp; Time:", lambda p: replace_p_label_value(p, "Date &amp; Time: ", "{{dateTime}}"))
    xml = replace_text_in_matching_p(xml, "Venue / Platform:", lambda p: replace_p_label_value(p, "Venue / Platform: ", "{{venuePlatform}}"))
    xml = replace_text_in_matching_p(xml, "Target Audience / Beneficiaries:", lambda p: replace_p_label_value(p, "Target Audience / Beneficiaries: ", "{{targetAudience}}"))
    xml = replace_text_in_matching_p(xml, "Total Participation:", lambda p: replace_p_label_value(p, "Total Participation: ", "{{totalParticipation}}"))
    xml = replace_text_in_matching_p(xml, "[Details of invited resource persons", lambda p: replace_p_single_run(p, "{{speakersIntro}}"))

    m_body = re.search(r"(<w:body\b[^>]*>)(.*)(</w:body>)", xml, flags=re.S)
    body = m_body.group(2)

    # Collapse speakers 1 & 2 into paragraph loop
    items = find_top_level(body)
    sp1 = next(i for i, it in enumerate(items) if it[0] == "p" and "[Speaker Name 1]" in get_p_text(it[3]))
    sp2 = next(i for i, it in enumerate(items) if it[0] == "p" and "[Speaker Name 2]" in get_p_text(it[3]))
    ref_sp = items[sp1][3]
    sp_block = (
        make_loop_marker_p(ref_sp, "{{FOR sp IN speakers}}")
        + replace_p_label_value(ref_sp, "{{$sp.name}}: ", "{{$sp.detail}}")
        + make_loop_marker_p(ref_sp, "{{END-FOR sp}}")
    )
    body = replace_top_level_span(body, sp1, sp2, sp_block)

    # Collapse 5 objectives into paragraph loop
    items = find_top_level(body)
    o1 = next(i for i, it in enumerate(items) if it[0] == "p" and "To state the primary goals" in get_p_text(it[3]))
    o5 = next(i for i, it in enumerate(items) if it[0] == "p" and "To gather feedback and establish" in get_p_text(it[3]))
    ref_o = items[o1][3]
    o_block = (
        make_loop_marker_p(ref_o, "{{FOR obj IN objectives}}")
        + replace_p_single_run(ref_o, "{{$obj}}")
        + make_loop_marker_p(ref_o, "{{END-FOR obj}}")
    )
    body = replace_top_level_span(body, o1, o5, o_block)

    # Collapse 2 session summary bullets into paragraph loop
    items = find_top_level(body)
    s1 = next(i for i, it in enumerate(items) if it[0] == "p" and "[Inauguration / Opening Session]" in get_p_text(it[3]))
    s2 = next(i for i, it in enumerate(items) if it[0] == "p" and "[Core Technical / Activity Session]" in get_p_text(it[3]))
    ref_s = items[s1][3]
    s_block = (
        make_loop_marker_p(ref_s, "{{FOR seg IN sessionSummary}}")
        + replace_p_label_value(ref_s, "{{$seg.sessionTitle}}: ", "{{$seg.details}}")
        + make_loop_marker_p(ref_s, "{{END-FOR seg}}")
    )
    body = replace_top_level_span(body, s1, s2, s_block)

    # Photo 2x2 grid (tbls[1])
    items = find_top_level(body)
    tbls = [(i, it) for i, it in enumerate(items) if it[0] == "tbl"]
    _, (_, ps, pe, p_tbl) = tbls[1]
    p_tbl = replace_cell_text(p_tbl, 0, 0, "{{IF hasPhoto1}}{{IMAGE photo1()}}{{photo1Caption}}{{END-IF}}{{IF !hasPhoto1}}Photo 1{{END-IF}}", p_idx=-1)
    p_tbl = replace_cell_text(p_tbl, 0, 1, "{{IF hasPhoto2}}{{IMAGE photo2()}}{{photo2Caption}}{{END-IF}}{{IF !hasPhoto2}}Photo 2{{END-IF}}", p_idx=-1)
    p_tbl = replace_cell_text(p_tbl, 1, 0, "{{IF hasPhoto3}}{{IMAGE photo3()}}{{photo3Caption}}{{END-IF}}{{IF !hasPhoto3}}Photo 3{{END-IF}}", p_idx=-1)
    p_tbl = replace_cell_text(p_tbl, 1, 1, "{{IF hasPhoto4}}{{IMAGE photo4()}}{{photo4Caption}}{{END-IF}}{{IF !hasPhoto4}}Photo 4{{END-IF}}", p_idx=-1)
    body = body[:ps] + p_tbl + body[pe:]

    xml = xml[:m_body.start(2)] + body + xml[m_body.end(2):]

    xml = replace_text_in_matching_p(xml, "[Media gallery highlighting", lambda p: replace_p_single_run(p, "{{outcomesSummary}}"))
    xml = replace_text_in_matching_p(xml, "[The event concluded successfully", lambda p: replace_p_single_run(p, "{{conclusion}}"))
    xml = replace_text_in_matching_p(xml, "Prof. Yugashree Pawar", lambda p: replace_p_single_run(p, "{{advisorName}}"))
    xml = replace_text_in_matching_p(xml, "Dr. Vishvas Kalunge", lambda p: replace_p_single_run(p, "{{sdpHeadName}}"))
    xml = replace_text_in_matching_p(xml, "Dr. Abhijit Dandavate", lambda p: replace_p_single_run(p, "{{principalName}}"))
    return xml


TAGGERS = {
    "AI & ML - Application Template.docx": tag_application,
    "AI & ML - Budget Utilization Template.docx": tag_budget,
    "AI & ML - Closing Meeting Report Template.docx": tag_closing_meeting,
    "AI & ML - Feedback Form Template.docx": tag_feedback,
    "AI & ML - Notice Template.docx": tag_notice,
    "AI & ML - Project Proposal Template.docx": tag_project_proposal,
    "AI & ML - Report Template.docx": tag_report,
}


def main():
    import xml.etree.ElementTree as ET
    for fn, tagger in TAGGERS.items():
        src = os.path.join(SRC_DIR, fn)
        dst = os.path.join(OUT_DIR, fn)
        with zipfile.ZipFile(src, "r") as zin:
            doc_xml = zin.read("word/document.xml").decode("utf-8")
            new_doc_xml = tagger(doc_xml)
            if fn in {
                "AI & ML - Budget Utilization Template.docx",
                "AI & ML - Notice Template.docx",
                "AI & ML - Project Proposal Template.docx",
                "AI & ML - Report Template.docx",
            }:
                new_doc_xml = pin_signature_table_to_bottom(new_doc_xml)
            # Validate well-formedness WITHOUT writing ElementTree output!
            ET.fromstring(new_doc_xml.encode("utf-8"))
            with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
                for info in zin.infolist():
                    if info.filename == "word/document.xml":
                        zout.writestr(info, new_doc_xml.encode("utf-8"))
                    else:
                        zout.writestr(info, zin.read(info.filename))
        tags = sorted(set(re.findall(r"\{\{[^}]+\}\}", new_doc_xml)))
        print(f"OK | {fn} ({os.path.getsize(dst)} B) | {len(tags)} tags")


if __name__ == "__main__":
    main()
