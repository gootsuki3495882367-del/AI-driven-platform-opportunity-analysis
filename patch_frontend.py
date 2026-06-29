import sys

def patch_app():
    with open("src/App.jsx", "r") as f:
        content = f.read()

    # Pass stats to SegmentationModel and OpportunityMatrix
    content = content.replace("<OpportunityMatrix activeAlert={activeAlert} lang={lang} />", "<OpportunityMatrix activeAlert={activeAlert} lang={lang} stats={stats} />")
    content = content.replace("<SegmentationModel lang={lang} />", "<SegmentationModel lang={lang} stats={stats} />")

    with open("src/App.jsx", "w") as f:
        f.write(content)

def patch_segmentation():
    with open("src/components/SegmentationModel.jsx", "r") as f:
        content = f.read()

    # Update component definition
    content = content.replace("const SegmentationModel = ({ lang }) => {", "const SegmentationModel = ({ lang, stats }) => {")

    # Update chart data to be dynamic based on stats.marketShare
    data_search = """  const data = [
    { name: t.loyal, value: 45, color: '#00843d' },
    { name: t.discount, value: 30, color: '#ffb81c' },
    { name: t.occasional, value: 15, color: '#64748b' },
    { name: t.new, value: 10, color: '#10b981' }
  ];"""

    data_replace = """  const baseShare = stats?.marketShare || 18.5;
  const loyalVal = Math.round(baseShare * 2.5);
  const discountVal = Math.round(baseShare * 1.5);
  const occasionalVal = 15;
  const newVal = 100 - loyalVal - discountVal - occasionalVal;

  const data = [
    { name: t.loyal, value: loyalVal, color: '#00843d' },
    { name: t.discount, value: discountVal, color: '#ffb81c' },
    { name: t.occasional, value: occasionalVal, color: '#64748b' },
    { name: t.new, value: newVal > 0 ? newVal : 5, color: '#10b981' }
  ];"""

    content = content.replace(data_search, data_replace)

    # Update hardcoded 45% in HTML
    content = content.replace("<strong>{t.loyal.toUpperCase()} (45%)</strong>", "<strong>{t.loyal.toUpperCase()} ({loyalVal}%)</strong>")

    with open("src/components/SegmentationModel.jsx", "w") as f:
        f.write(content)

def patch_opportunity():
    with open("src/components/OpportunityMatrix.jsx", "r") as f:
        content = f.read()

    # Update component definition
    content = content.replace("const OpportunityMatrix = ({ activeAlert, lang }) => {", "const OpportunityMatrix = ({ activeAlert, lang, stats }) => {")

    # Make data dynamic based on stats
    data_search = """  // Mock data for the 4-Dimension Matrix
  const defaultData = [
    { subject: t.price, A: 80, B: 70, fullMark: 100 },
    { subject: t.inventory, A: 90, B: 85, fullMark: 100 },
    { subject: t.trend, A: 60, B: 50, fullMark: 100 },
    { subject: t.competitor, A: 40, B: 60, fullMark: 100 },
    { subject: t.sentiment, A: 75, B: 80, fullMark: 100 },
  ];

  const data = activeAlert ? [
    { subject: t.price, A: activeAlert.type.includes('Pricing') || activeAlert.type.includes('价格') ? 30 : 80, B: 70, fullMark: 100 },
    { subject: t.inventory, A: activeAlert.platform === 'Aldi' ? 40 : 90, B: 85, fullMark: 100 },
    { subject: t.trend, A: 60, B: 50, fullMark: 100 },
    { subject: t.competitor, A: 90, B: 60, fullMark: 100 },
    { subject: t.sentiment, A: 75, B: 80, fullMark: 100 },
  ] : defaultData;"""

    data_replace = """  // Dynamic data for the 4-Dimension Matrix based on stats
  const priceScore = stats?.competitorGap ? Math.max(0, 100 + stats.competitorGap * 2) : 80;
  const invScore = stats?.inventory ? Math.min(100, (stats.inventory / 200) * 100) : 90;
  const trendScore = stats?.marketShare ? Math.min(100, stats.marketShare * 3) : 60;

  const defaultData = [
    { subject: t.price, A: priceScore, B: 70, fullMark: 100 },
    { subject: t.inventory, A: invScore, B: 85, fullMark: 100 },
    { subject: t.trend, A: trendScore, B: 50, fullMark: 100 },
    { subject: t.competitor, A: 40, B: 60, fullMark: 100 },
    { subject: t.sentiment, A: stats?.sentiment || 75, B: 80, fullMark: 100 },
  ];

  const data = activeAlert ? [
    { subject: t.price, A: activeAlert.type.includes('Pricing') || activeAlert.type.includes('价格') ? 30 : priceScore, B: 70, fullMark: 100 },
    { subject: t.inventory, A: activeAlert.platform === 'Aldi' ? 40 : invScore, B: 85, fullMark: 100 },
    { subject: t.trend, A: trendScore, B: 50, fullMark: 100 },
    { subject: t.competitor, A: 90, B: 60, fullMark: 100 },
    { subject: t.sentiment, A: stats?.sentiment || 75, B: 80, fullMark: 100 },
  ] : defaultData;"""

    content = content.replace(data_search, data_replace)

    with open("src/components/OpportunityMatrix.jsx", "w") as f:
        f.write(content)

patch_app()
patch_segmentation()
patch_opportunity()
