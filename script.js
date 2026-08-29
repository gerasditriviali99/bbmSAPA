// script.js

// MASUKKAN URL WEB APP GOOGLE APPS SCRIPT KAMU DI SINI
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwAPFgeLw1dHULQ9lJKPhzymdLEElsxwVGSMpVraXWH3ndLURxZeqszXRzdq8Q7vk5KHA/exec";

let allDataCache = []; 
let currentFilteredData = [];
let currentPage = 1;
const rowsPerPage = 10; 
let bbmChartInstance = null; 

// --- Utilities ---
const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
};

const formatDate = (dateString) => {
    if(!dateString) return "-";
    const date = new Date(dateString);
    if(isNaN(date.getTime())) return dateString; 
    return date.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getBBMColor = (jenis) => {
    const colors = {
        'Pertalite': 'bg-green-100 text-green-700 border-green-200',
        'Pertamax': 'bg-blue-100 text-blue-700 border-blue-200',
        'Biosolar': 'bg-stone-100 text-stone-700 border-stone-200',
        'Dexlite': 'bg-emerald-100 text-emerald-700 border-emerald-200',
        'Pertamina Dex': 'bg-red-100 text-red-700 border-red-200'
    };
    return colors[jenis] || 'bg-slate-100 text-slate-700 border-slate-200';
};

// --- Mengambil Data dari Sheet ---
async function muatDataDariSheets() {
    const tbody = document.getElementById('tabelBody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center p-8"><div class="flex flex-col items-center justify-center text-slate-400 gap-2"><i class="ph ph-spinner-gap animate-spin text-3xl"></i><span>Menarik data dari cloud...</span></div></td></tr>';

    try {
        const response = await fetch(WEB_APP_URL);
        allDataCache = await response.json();
        
        // Urutkan data berdasarkan tanggal
        allDataCache.sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
        currentFilteredData = [...allDataCache];
        
        currentPage = 1; 
        renderTabel(currentFilteredData);

    } catch (error) {
        console.error(error);
        tbody.innerHTML = '<tr><td colspan="5" class="text-center p-8 text-red-500 bg-red-50 rounded-xl"><div class="flex items-center justify-center gap-2"><i class="ph ph-warning-circle text-xl"></i> Gagal terhubung ke Google Sheets.</div></td></tr>';
    }
}

// --- Render Grafik ---
function renderDashboard(data) {
    let totalBiaya = 0;
    let totalLiter = 0;
    const bbmData = {};

    data.forEach(item => {
        const harga = parseFloat(item.harga || 0);
        const liter = parseFloat(item.liter || 0);
        totalBiaya += harga;
        totalLiter += liter;

        const jenis = item.jenisBBM || 'Lainnya';
        if (!bbmData[jenis]) bbmData[jenis] = 0;
        bbmData[jenis] += harga;
    });

    document.getElementById('dashTotalBiaya').innerText = formatRupiah(totalBiaya);
    document.getElementById('dashTotalLiter').innerText = totalLiter.toFixed(2) + ' L';

    const labels = Object.keys(bbmData);
    const values = Object.values(bbmData);
    const bgColors = labels.map(jenis => {
        if(jenis === 'Pertalite') return '#22c55e';
        if(jenis === 'Pertamax') return '#3b82f6';
        if(jenis === 'Biosolar') return '#78716c';
        if(jenis === 'Dexlite') return '#10b981';
        if(jenis === 'Pertamina Dex') return '#ef4444';
        return '#cbd5e1';
    });

    const ctx = document.getElementById('bbmChart').getContext('2d');
    if (bbmChartInstance) bbmChartInstance.destroy();

    bbmChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: bgColors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false, cutout: '65%',
            plugins: {
                legend: { position: 'right', labels: { font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 }, usePointStyle: true, padding: 20 } },
                tooltip: { callbacks: { label: function(context) { return ' ' + context.label + ': ' + formatRupiah(context.raw); } } }
            }
        }
    });
}

// --- Render Tabel Data & Pagination ---
function renderTabel(data) {
    const tbody = document.getElementById('tabelBody');
    const paginationDiv = document.getElementById('paginationControls');
    tbody.innerHTML = '';
    let totalBiaya = 0;

    renderDashboard(data);

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center p-8 text-slate-500 font-medium bg-slate-50/50 rounded-xl">Data tidak ditemukan.</td></tr>';
        document.getElementById('totalBiayaBawah').innerText = formatRupiah(0);
        paginationDiv.innerHTML = ''; 
        return;
    }

    data.forEach((item) => totalBiaya += parseFloat(item.harga || 0));
    document.getElementById('totalBiayaBawah').innerText = formatRupiah(totalBiaya);

    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    const paginatedData = data.slice(startIndex, endIndex);

    paginatedData.forEach((item) => {
        tbody.innerHTML += `
            <tr class="hover:bg-slate-50/80 transition-colors duration-150 border-b border-slate-50 group">
                <td class="p-4 text-slate-600">${formatDate(item.tanggal)}</td>
                <td class="p-4 font-bold text-slate-800 tracking-wide">${item.nopol}</td>
                <td class="p-4"><span class="px-3 py-1 text-xs font-bold rounded-full border ${getBBMColor(item.jenisBBM)}">${item.jenisBBM}</span></td>
                <td class="p-4 text-slate-600 text-right">${parseFloat(item.liter).toFixed(2)} <span class="text-xs text-slate-400">L</span></td>
                <td class="p-4 font-semibold text-slate-800 text-right">${formatRupiah(item.harga)}</td>
            </tr>
        `;
    });

    renderPagination(data.length);
}

function renderPagination(totalItems) {
    const totalPages = Math.ceil(totalItems / rowsPerPage);
    const paginationDiv = document.getElementById('paginationControls');
    
    const startItem = ((currentPage - 1) * rowsPerPage) + 1;
    const endItem = Math.min(currentPage * rowsPerPage, totalItems);

    let html = `
        <div class="text-sm text-slate-500 font-medium text-center sm:text-left w-full sm:w-auto">
            Menampilkan <span class="font-bold text-slate-700">${startItem}</span> - 
            <span class="font-bold text-slate-700">${endItem}</span> dari 
            <span class="font-bold text-slate-700">${totalItems}</span> data
        </div>
        <div class="flex gap-1 justify-center w-full sm:w-auto">
    `;

    const prevDisabled = currentPage === 1;
    html += `<button onclick="changePage(${currentPage - 1})" class="px-3 py-1.5 rounded-lg border flex items-center justify-center ${prevDisabled ? 'border-slate-100 text-slate-300 cursor-not-allowed bg-slate-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 bg-white transition-colors'}" ${prevDisabled ? 'disabled' : ''}><i class="ph ph-caret-left"></i></button>`;

    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);

    for (let i = startPage; i <= endPage; i++) {
        if (i === currentPage) {
            html += `<button class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold shadow-sm">${i}</button>`;
        } else {
            html += `<button onclick="changePage(${i})" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors">${i}</button>`;
        }
    }

    const nextDisabled = currentPage === totalPages;
    html += `<button onclick="changePage(${currentPage + 1})" class="px-3 py-1.5 rounded-lg border flex items-center justify-center ${nextDisabled ? 'border-slate-100 text-slate-300 cursor-not-allowed bg-slate-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 bg-white transition-colors'}" ${nextDisabled ? 'disabled' : ''}><i class="ph ph-caret-right"></i></button>`;
    
    html += `</div>`;
    paginationDiv.innerHTML = html;
}

function changePage(page) {
    const totalPages = Math.ceil(currentFilteredData.length / rowsPerPage);
    if (page < 1 || page > totalPages) return; 
    currentPage = page;
    renderTabel(currentFilteredData);
}

// --- Filter Controls ---
function terapkanFilter() {
    const start = document.getElementById('filterStart').value;
    const end = document.getElementById('filterEnd').value;

    if(!start && !end) return;

    currentFilteredData = allDataCache.filter(item => {
        const itemDate = new Date(item.tanggal);
        itemDate.setHours(0,0,0,0);
        
        let isAfterStart = true, isBeforeEnd = true;

        if(start) {
            const startDate = new Date(start);
            startDate.setHours(0,0,0,0);
            isAfterStart = itemDate >= startDate;
        }
        if(end) {
            const endDate = new Date(end);
            endDate.setHours(0,0,0,0);
            isBeforeEnd = itemDate <= endDate;
        }

        return isAfterStart && isBeforeEnd;
    });

    currentPage = 1; 
    renderTabel(currentFilteredData);
}

function resetFilter() {
    document.getElementById('filterStart').value = '';
    document.getElementById('filterEnd').value = '';
    currentFilteredData = [...allDataCache];
    currentPage = 1; 
    renderTabel(currentFilteredData);
}

// --- FITUR DOWNLOAD PDF ---
function downloadPDF() {
    if(currentFilteredData.length === 0) {
        alert("Tidak ada data untuk diunduh!");
        return;
    }

    try {
        const doc = new jsPDF('p', 'mm', 'a4');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text("FORM REKAP PEMBELIAN BBM SAPA", 14, 20); 

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        const start = document.getElementById('filterStart').value;
        const end = document.getElementById('filterEnd').value;
        let periode = "Semua Waktu";
        if(start && end) periode = `${formatDate(start)} s/d ${formatDate(end)}`;
        else if(start) periode = `Mulai ${formatDate(start)}`;
        else if(end) periode = `Hingga ${formatDate(end)}`;
        doc.text(`Periode: ${periode}`, 14, 27);

        const tableColumn = ["Tanggal", "No. Polisi", "Jenis BBM", "Liter", "Total Harga"];
        const tableRows = [];
        let totalHargaPDF = 0;

        currentFilteredData.forEach(item => {
            const ltr = parseFloat(item.liter || 0);
            const hrg = parseFloat(item.harga || 0);
            totalHargaPDF += hrg;
            tableRows.push([formatDate(item.tanggal), item.nopol.toUpperCase(), item.jenisBBM, ltr.toFixed(2), formatRupiah(hrg)]);
        });

        doc.autoTable({
            startY: 32,
            head: [tableColumn],
            body: tableRows,
            theme: 'grid',
            headStyles: { fillColor: [5, 150, 105], textColor: 255 },
            styles: { fontSize: 9, cellPadding: 3 },
            columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
            foot: [[ { content: 'TOTAL KESELURUHAN', colSpan: 4, styles: { halign: 'right' } }, formatRupiah(totalHargaPDF) ]],
            footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' }
        });

        let finalY = doc.lastAutoTable.finalY + 25; 
        if (finalY > 250) { doc.addPage(); finalY = 30; }

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Dibuat oleh,", 40, finalY, { align: "center" });
        doc.text("Mengetahui,", 105, finalY, { align: "center" });
        doc.text("Menyetujui,", 170, finalY, { align: "center" });
        finalY += 25;
        doc.setFont("helvetica", "bold");
        doc.text("( PEJABAT TOKO )", 40, finalY, { align: "center" });
        doc.text("( AC )", 105, finalY, { align: "center" });
        doc.text("( AM )", 170, finalY, { align: "center" });

        doc.save(`Rekap_BBM_SAPA_${new Date().getTime()}.pdf`);
        
    } catch (error) {
        console.error("Gagal membuat PDF:", error);
        alert("Terjadi kesalahan saat membuat PDF.");
    }
}

// --- FITUR RESET / HAPUS DATA CLOUD ---
async function resetDataCloud() {
    // Peringatan 1
    const konfirmasiPertama = confirm("AWAS! Anda akan MENGHAPUS SEMUA DATA di sistem ini untuk memulai laporan baru.\n\nPastikan Anda SUDAH MENGUNDUH PDF sebagai arsip bulan ini.\n\nLanjutkan?");
    if (!konfirmasiPertama) return;

    // Peringatan 2
    const konfirmasiKedua = confirm("Tindakan ini PERMANEN dan data di Google Sheets akan dikosongkan menjadi 0.\n\nApakah Anda benar-benar yakin?");
    if (!konfirmasiKedua) return;

    try {
        // UI Loading
        const tbody = document.getElementById('tabelBody');
        tbody.innerHTML = '<tr><td colspan="5" class="text-center p-8"><div class="flex flex-col items-center justify-center text-rose-500 gap-2"><i class="ph ph-spinner-gap animate-spin text-3xl"></i><span>Sedang mengosongkan data di cloud...</span></div></td></tr>';

        await fetch(WEB_APP_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: "reset" })
        });

        // Toast Notification Sukses
        const toast = document.createElement('div');
        toast.className = 'fixed bottom-4 right-4 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 transform translate-y-0 transition-all duration-300 z-50';
        toast.innerHTML = '<i class="ph-fill ph-trash text-rose-400 text-xl"></i> Papan kerja berhasil dikosongkan!';
        document.body.appendChild(toast);
        setTimeout(() => { toast.classList.add('opacity-0', 'translate-y-4'); setTimeout(() => toast.remove(), 300); }, 3000);

        // Muat ulang (data kosong)
        muatDataDariSheets();

    } catch (error) {
        console.error(error);
        alert('Terjadi kesalahan jaringan saat mencoba menghapus data.');
        muatDataDariSheets(); 
    }
}

// --- SUBMIT FORM DATA BARU ---
document.getElementById('formBBM').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const btnSimpan = document.getElementById('btnSimpan');
    const originalBtnContent = btnSimpan.innerHTML;
    btnSimpan.disabled = true;
    btnSimpan.innerHTML = '<i class="ph ph-spinner-gap animate-spin text-xl"></i><span>Menyimpan...</span>';

    const newData = {
        tanggal: document.getElementById('tanggal').value,
        nopol: document.getElementById('nopol').value,
        jenisBBM: document.getElementById('jenisBBM').value,
        liter: document.getElementById('liter').value,
        harga: document.getElementById('harga').value
    };

    try {
        await fetch(WEB_APP_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(newData)
        });

        const toast = document.createElement('div');
        toast.className = 'fixed bottom-4 right-4 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 transform translate-y-0 transition-all duration-300 z-50';
        toast.innerHTML = '<i class="ph-fill ph-check-circle text-emerald-400 text-xl"></i> Data berhasil disimpan!';
        document.body.appendChild(toast);
        setTimeout(() => { toast.classList.add('opacity-0', 'translate-y-4'); setTimeout(() => toast.remove(), 300); }, 3000);

        this.reset();
        muatDataDariSheets(); 
    } catch (error) {
        console.error(error);
        alert('Gagal menyimpan data ke cloud.');
    } finally {
        btnSimpan.disabled = false;
        btnSimpan.innerHTML = originalBtnContent;
    }
});

// --- Initialize App ---
muatDataDariSheets();
