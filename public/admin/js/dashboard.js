if (!AdminAuth.requireAuth()) {
  throw new Error('unauthorized');
}

let chart;
let currentRange = 7;

const scentName = (n) => `香味 ${n}`;

const renderCards = (data) => {
  document.getElementById('totalPlayers').textContent = data.totals.players;
  document.getElementById('totalSessions').textContent = data.totals.sessions;
  document.getElementById('totalCompleted').textContent = data.totals.completed;

  const top = data.top_scents?.[0];
  if (!top || top.count === 0) {
    document.getElementById('topScent').textContent = '—';
    document.getElementById('topScentHint').textContent = '暫無香味選擇';
  } else {
    document.getElementById('topScent').textContent = scentName(top.scent);
    document.getElementById('topScentHint').textContent = `共 ${top.count} 次`;
  }

  document.getElementById('rangeLabel').textContent =
    `範圍：${data.start_date} — ${data.end_date}（香港日）`;
};

const renderChart = (data) => {
  const labels = data.series.map((d) => d.date);
  const ctx = document.getElementById('trendChart');

  const datasets = [
    {
      label: '玩家人數',
      data: data.series.map((d) => d.players),
      borderColor: '#f08a3a',
      backgroundColor: 'rgba(240, 138, 58, 0.12)',
      tension: 0.35,
      fill: false,
      yAxisID: 'y',
    },
    {
      label: '總場次',
      data: data.series.map((d) => d.sessions),
      borderColor: '#5b6b73',
      backgroundColor: 'rgba(91, 107, 115, 0.12)',
      tension: 0.35,
      fill: false,
      yAxisID: 'y',
    },
    {
      label: '香味 1',
      data: data.series.map((d) => d.scent_1),
      borderColor: '#3cb371',
      tension: 0.35,
      fill: false,
      yAxisID: 'y1',
    },
    {
      label: '香味 2',
      data: data.series.map((d) => d.scent_2),
      borderColor: '#4c8bfd',
      tension: 0.35,
      fill: false,
      yAxisID: 'y1',
    },
    {
      label: '香味 3',
      data: data.series.map((d) => d.scent_3),
      borderColor: '#d94874',
      tension: 0.35,
      fill: false,
      yAxisID: 'y1',
    },
  ];

  if (chart) {
    chart.destroy();
  }

  chart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'bottom',
        },
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(0,0,0,0.05)',
            borderDash: [4, 4],
          },
        },
        y: {
          position: 'left',
          beginAtZero: true,
          title: { display: true, text: '人數 / 場次' },
          grid: {
            color: 'rgba(0,0,0,0.05)',
            borderDash: [4, 4],
          },
        },
        y1: {
          position: 'right',
          beginAtZero: true,
          title: { display: true, text: '香味次數' },
          grid: { drawOnChartArea: false },
        },
      },
    },
  });
};

const loadDashboard = async (range = currentRange) => {
  currentRange = range;
  const data = await AdminAuth.api(`/dashboard?range=${range}`);
  renderCards(data);
  renderChart(data);
};

document.getElementById('rangeTabs').addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-range]');
  if (!button) return;

  document.querySelectorAll('#rangeTabs button').forEach((el) => el.classList.remove('active'));
  button.classList.add('active');

  try {
    await loadDashboard(Number(button.dataset.range));
  } catch (error) {
    alert(error.message);
  }
});

loadDashboard().catch((error) => alert(error.message));
