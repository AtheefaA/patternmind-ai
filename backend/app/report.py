import io
from xml.sax.saxutils import escape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate


def build_pdf(name, result):
    styles = getSampleStyleSheet()
    story = []

    def add(text, style="BodyText"):
        story.append(Paragraph(escape(str(text)), styles[style]))

    add(f"PatternMind AI report: {name}", "Title")
    add("Summary", "Heading2")
    for key, value in result["summary"].items():
        add(f"{key}: {value}")
    add("Patterns", "Heading2")
    for item in result["insights"]:
        add(f"{item['title']}. {item['why']}")
    extra = result.get("advanced")
    if extra:
        add("Unusual records", "Heading2")
        for r in extra["anomalies"]:
            why = ", ".join(f"{x['feature']} = {x['value']}" for x in r["reasons"])
            add(f"Row {r['row']} (score {r['score']}): {why}")
        m = extra["model"]
        add("Prediction model", "Heading2")
        add(f"Target {m['target']}. {m['metric']}: {m['score']}, baseline {m['baseline']}.")
    add("These are exploratory results and do not prove cause.", "Italic")

    buffer = io.BytesIO()
    SimpleDocTemplate(buffer).build(story)
    return buffer.getvalue()