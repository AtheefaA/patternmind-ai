export const demo = {
  datasets: [{ id: 1, name: 'sample_customers.csv', uploaded: 'Sample' }],
  analysis: {
    summary: { Rows: 1200, Columns: 5, 'Missing values': 34, Duplicates: 8 },
    insights: [
      { title: 'Short tenure goes with higher churn', why: 'Tenure is the strongest SHAP factor.', significance: 0.97, consistency: 0.91, confidence: 0.88, impact: 0.9 },
      { title: 'High charges cluster with support calls', why: 'Seen in most resampled runs.', significance: 0.92, consistency: 0.78, confidence: 0.8, impact: 0.74 },
      { title: 'A small group has unusual spending', why: 'Flagged by anomaly detection.', significance: 0.7, consistency: 0.66, confidence: 0.62, impact: 0.55 },
    ],
    columns: ['tenure', 'charges', 'calls', 'spend', 'churn'],
    correlation: [[1,-.2,-.3,.6,-.5],[-.2,1,.5,.3,.4],[-.3,.5,1,.1,.45],[.6,.3,.1,1,-.2],[-.5,.4,.45,-.2,1]],
    points: Array.from({ length: 90 }, (_, i) => ({
      x: [20, 50, 75][i % 3] + ((i * 37) % 17) - 8,
      y: [70, 35, 65][i % 3] + ((i * 53) % 19) - 9,
      cluster: i % 3,
    })),
    anomalies: [{ row: 87, column: 'spend', value: 9840, score: 0.94 }, { row: 412, column: 'calls', value: 31, score: 0.87 }],
    shap: [{ feature: 'tenure', value: 0.31 }, { feature: 'calls', value: 0.22 }, { feature: 'charges', value: 0.18 }, { feature: 'spend', value: 0.07 }],
  },
}
