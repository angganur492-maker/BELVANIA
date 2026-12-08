const $ = s => document.querySelector(s);
const MAX_ITEM = 10;
const KEY = 'irasela_catatan';
const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const num = v => parseFloat(v) || 0;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let activeId = null;

/* ---------- Navigasi ---------- */
$('#btnMulai').addEventListener('click', () => {
  $('#page1').classList.remove('active');
  $('#page2').classList.add('active');
  window.scrollTo(0, 0);
});
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.tabpane').forEach(x => x.classList.remove('active'));
  t.classList.add('active');
  $('#tab-' + t.dataset.tab).classList.add('active');
  if (t.dataset.tab === 'catatan') renderCatatan();
  window.scrollTo(0, 0);
}));

/* ---------- Tanggal ---------- */
function formatTanggal(iso) {
  if (!iso) return '-';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return HARI[dt.getDay()] + ', ' + dt.toLocaleDateString('id-ID', {day:'numeric', month:'long', year:'numeric'});
}
function setToday() {
  const n = new Date(), p = x => String(x).padStart(2, '0');
  $('#tanggal').value = `${n.getFullYear()}-${p(n.getMonth()+1)}-${p(n.getDate())}`;
  updateHari();
}
function updateHari() { $('#hari').textContent = formatTanggal($('#tanggal').value); calc(); }
$('#tanggal').addEventListener('change', updateHari);

/* ---------- Item barang ---------- */
function addItem() {
  const list = $('#itemList');
  if (list.children.length >= MAX_ITEM) return alert('Maksimal ' + MAX_ITEM + ' barang.');
  const div = document.createElement('div');
  div.className = 'item';
  div.innerHTML = `
    <div class="item-head"><span class="no"></span><button class="del" type="button">×</button></div>
    <div class="grid3">
      <div class="full"><label>Nama barang</label><input class="nama" placeholder="Contoh: Dress"></div>
      <div><label>Harga dari penjual</label><input class="hmodal" type="number" inputmode="numeric" placeholder="0"></div>
      <div><label>Jumlah</label><input class="qty" type="number" inputmode="numeric" placeholder="1"></div>
      <div class="full"><label>Harga jual ke pembeli</label><input class="jual" type="number" inputmode="numeric" placeholder="0"></div>
    </div>`;
  div.querySelectorAll('input').forEach(i => i.addEventListener('input', calc));
  div.querySelector('.del').addEventListener('click', () => { div.remove(); calc(); });
  list.appendChild(div);
  calc();
}
$('#btnAdd').addEventListener('click', addItem);
['bensin','jajan','lain'].forEach(id => $('#' + id).addEventListener('input', calc));

function getData() {
  const items = [...document.querySelectorAll('.item')].map((el, i) => {
    const modal = num(el.querySelector('.hmodal').value);
    const qty = num(el.querySelector('.qty').value);
    const jual = num(el.querySelector('.jual').value);
    return {
      nama: el.querySelector('.nama').value.trim() || 'Barang ' + (i + 1),
      modal, qty, jual, profit: (jual - modal) * qty
    };
  });
  const untung = items.reduce((a, b) => a + b.profit, 0);
  const bensin = num($('#bensin').value), jajan = num($('#jajan').value), lain = num($('#lain').value);
  const keluar = bensin + jajan + lain;
  return { tanggal: $('#tanggal').value, items, untung, bensin, jajan, lain, keluar, final: untung - keluar };
}

function calc() {
  const d = getData();
  document.querySelectorAll('.item .no').forEach((s, i) => s.textContent = 'Barang ' + (i + 1));
  $('#countItem').textContent = `(${d.items.length}/${MAX_ITEM})`;
  $('#hasilList').innerHTML = d.items.length
    ? d.items.map(it => `<div class="row"><span>${esc(it.nama)}<br><small class="muted">(${rp(it.jual)} − ${rp(it.modal)}) × ${it.qty}</small></span>
        <b class="${it.profit < 0 ? 'minus' : 'plus'}">${rp(it.profit)}</b></div>`).join('')
    : 'Belum ada barang.';
  $('#untung').textContent = rp(d.untung);
  $('#totalKeluar').textContent = rp(d.keluar);
  $('#struk').innerHTML = strukHTML(d);
}

/* ---------- Struk ---------- */
function strukHTML(d) {
  const rows = d.items.map(it => `
    <div>${esc(it.nama)}</div>
    <div class="r sub"><span>${it.qty} x (${rp(it.jual)} − ${rp(it.modal)})</span><span>${rp(it.profit)}</span></div>`).join('')
    || '<div class="c sub">- belum ada barang -</div>';
  return `
    <div class="shop">Ira Sela Shop</div>
    <div class="c sub">Struk Pendapatan COD</div>
    <hr>
    <div class="c">${formatTanggal(d.tanggal)}</div>
    <hr>${rows}<hr>
    <div class="r"><span>Keuntungan</span><span>${rp(d.untung)}</span></div>
    <div class="r"><span>Uang bensin</span><span>- ${rp(d.bensin)}</span></div>
    <div class="r"><span>Uang jajan</span><span>- ${rp(d.jajan)}</span></div>
    <div class="r"><span>Kebutuhan lain</span><span>- ${rp(d.lain)}</span></div>
    <hr>
    <div class="r big"><span>TOTAL BERSIH</span><span>${rp(d.final)}</span></div>
    <hr><div class="c sub">Terima kasih ♥</div>`;
}

/* ---------- Simpan & catatan ---------- */
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const store = arr => localStorage.setItem(KEY, JSON.stringify(arr));

$('#btnSimpan').addEventListener('click', () => {
  const d = getData();
  if (!d.tanggal) return alert('Isi tanggal dulu.');
  if (!d.items.length) return alert('Tambahkan minimal 1 barang.');
  d.id = Date.now();
  const all = load(); all.unshift(d); store(all);
  alert('Tersimpan di Catatan!');
  resetForm();
  document.querySelector('[data-tab="catatan"]').click();
});

function resetForm() {
  $('#itemList').innerHTML = '';
  ['bensin','jajan','lain'].forEach(id => $('#' + id).value = '');
  setToday(); addItem();
}
$('#btnReset').addEventListener('click', () => { if (confirm('Kosongkan semua isian?')) resetForm(); });

function renderCatatan() {
  const all = load().sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id);
  // akumulasi dihitung dari tanggal paling lama ke terbaru
  let run = 0;
  const akum = {};
  [...all].reverse().forEach(d => { run += d.final; akum[d.id] = run; });
  $('#catatanList').innerHTML = all.length
    ? all.map(d => `<div class="note" data-id="${d.id}">
        <div><div class="t">${formatTanggal(d.tanggal)}</div><div class="d">${d.items.length} barang · Akumulasi ${rp(akum[d.id])}</div></div>
        <b class="${d.final < 0 ? 'minus' : 'plus'}">${rp(d.final)}</b></div>`).join('')
    : '<p class="muted">Belum ada catatan tersimpan.</p>';
  $('#totalAkumulasi').textContent = rp(run);
  $('#totalAkumulasi').className = 'total-big ' + (run < 0 ? 'minus' : '');
  $('#totalInfo').textContent = all.length + ' catatan, dijumlahkan dari semua hari';
  document.querySelectorAll('.note').forEach(n => n.addEventListener('click', () => {
    const d = load().find(x => x.id == n.dataset.id);
    if (!d) return;
    activeId = d.id;
    $('#modalStruk').innerHTML = strukHTML(d);
    $('#modal').classList.add('show');
  }));
}
$('#btnTutup').addEventListener('click', () => $('#modal').classList.remove('show'));
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').classList.remove('show'); });
$('#btnHapus').addEventListener('click', () => {
  if (!confirm('Hapus catatan ini?')) return;
  store(load().filter(x => x.id !== activeId));
  $('#modal').classList.remove('show');
  renderCatatan();
});

/* ---------- Init ---------- */
setToday();
addItem();
