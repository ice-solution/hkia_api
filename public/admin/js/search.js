if (!AdminAuth.requireAuth()) {
  throw new Error('unauthorized');
}

let page = 1;
const limit = 20;

const todayHkt = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Hong_Kong',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

document.getElementById('date').value = todayHkt();

const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const buildQuery = () => {
  const form = new FormData(document.getElementById('searchForm'));
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));

  for (const [key, value] of form.entries()) {
    if (String(value).trim()) {
      params.set(key, String(value).trim());
    }
  }
  return params.toString();
};

const renderRows = (items) => {
  const tbody = document.getElementById('rows');
  if (!items.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="muted">沒有符合的記錄</td></tr>';
    return;
  }

  tbody.innerHTML = items
    .map((item) => {
      const image = item.image_url
        ? `<a href="${escapeHtml(item.image_url)}" target="_blank" rel="noopener"><img class="thumb" src="${escapeHtml(item.image_url)}" alt="design" /></a>`
        : '<span class="muted">—</span>';
      const printStatus = item.print_status || '—';
      const printClass = item.print_status || '';

      return `
        <tr>
          <td>${escapeHtml(item.design_date_time)}</td>
          <td>
            <div>${escapeHtml(item.reference_no)}</div>
            <div class="muted">${escapeHtml(item.session_id)}</div>
          </td>
          <td>
            <div>${escapeHtml(item.from)}</div>
            <div class="muted">${escapeHtml(item.to)}</div>
          </td>
          <td>${escapeHtml(item.scent_selected)}</td>
          <td><span class="status ${escapeHtml(item.design_status)}">${escapeHtml(item.design_status)}</span></td>
          <td><span class="status ${escapeHtml(printClass)}">${escapeHtml(printStatus)}</span></td>
          <td>${escapeHtml(item.device_id)}</td>
          <td>${escapeHtml(item.location)}</td>
          <td>${image}</td>
        </tr>
      `;
    })
    .join('');
};

const loadSessions = async () => {
  const data = await AdminAuth.api(`/sessions?${buildQuery()}`);
  renderRows(data.items);
  document.getElementById('pageInfo').textContent =
    `第 ${data.page} / ${data.total_pages} 頁 · 共 ${data.total} 筆`;
  document.getElementById('prevBtn').disabled = data.page <= 1;
  document.getElementById('nextBtn').disabled = data.page >= data.total_pages;
};

document.getElementById('searchForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  page = 1;
  try {
    await loadSessions();
  } catch (error) {
    alert(error.message);
  }
});

document.getElementById('prevBtn').addEventListener('click', async () => {
  if (page <= 1) return;
  page -= 1;
  try {
    await loadSessions();
  } catch (error) {
    alert(error.message);
  }
});

document.getElementById('nextBtn').addEventListener('click', async () => {
  page += 1;
  try {
    await loadSessions();
  } catch (error) {
    alert(error.message);
  }
});

loadSessions().catch((error) => {
  document.getElementById('rows').innerHTML =
    `<tr><td colspan="9" class="muted">${escapeHtml(error.message)}</td></tr>`;
});
