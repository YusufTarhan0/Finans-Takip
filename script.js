// API anahtarları
const CURRENCY_API_KEY = 'DwubsVWBQzrAI1rY529XjbZy1rny84BA3XaIujP0';
const CURRENCY_API_URL = `https://api.freecurrencyapi.com/v1/latest?apikey=${CURRENCY_API_KEY}&base_currency=`;

// Altın fiyatları için ücretsiz API
const GOLD_API_URL = 'https://api.genelpara.com/embed/altin.json';

// Tarihsel veriler için API
const HISTORICAL_API = 'https://api.frankfurter.app';

// Grafik verileri
const chartData = {
    'USD/TRY': {
        title: 'USD/TRY Kuru',
        base: 'USD',
        target: 'TRY',
        data: [],
        color: '#2563eb',
        history: []
    },
    'EUR/TRY': {
        title: 'EUR/TRY Kuru',
        base: 'EUR',
        target: 'TRY',
        data: [],
        color: '#ef4444',
        history: []
    },
    'EUR/USD': {
        title: 'EUR/USD Kuru',
        base: 'EUR',
        target: 'USD',
        data: [],
        color: '#10b981',
        history: []
    },
    'GBP/TRY': {
        title: 'GBP/TRY Kuru',
        base: 'GBP',
        target: 'TRY',
        data: [],
        color: '#8b5cf6',
        history: []
    },
    'USD/JPY': {
        title: 'USD/JPY Kuru',
        base: 'USD',
        target: 'JPY',
        data: [],
        color: '#f59e0b',
        history: []
    },
    'XAU/TRY': {
        title: 'Altın (Gram)',
        base: 'XAU',
        target: 'TRY',
        data: [],
        color: '#f59e0b',
        history: []
    }
};

let currentChartIndex = 0;
const chartKeys = Object.keys(chartData);
let financialChart;
let updateInterval;
let currentRates = {};
let goldPrices = {};
let apiOnline = true;
let lastGoldPrices = {};

// DOM elementleri
const amountInput = document.getElementById('amount');
const fromCurrencySelect = document.getElementById('from-currency');
const toCurrencySelect = document.getElementById('to-currency');
const swapBtn = document.getElementById('swap-btn');
const convertBtn = document.getElementById('convert-btn');
const resultDiv = document.getElementById('result');
const currentChartTitle = document.getElementById('current-chart-title');
const prevChartBtn = document.getElementById('prev-chart');
const nextChartBtn = document.getElementById('next-chart');
const currentValue = document.getElementById('current-value');
const marketChange = document.getElementById('market-change');
const lastUpdate = document.getElementById('last-update');
const ratesList = document.getElementById('rates-list');
const refreshRatesBtn = document.getElementById('refresh-rates');
const apiStatusDot = document.getElementById('api-status-dot');
const apiStatusText = document.getElementById('api-status-text');
const goldPricesDiv = document.getElementById('gold-prices');

// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', function() {
    initializeChart();
    loadAllData();
    startChartRotation();
    
    // Her 30 saniyede bir verileri güncelle
    setInterval(loadAllData, 30000);
    
    // Event listener'lar
    convertBtn.addEventListener('click', convertCurrency);
    swapBtn.addEventListener('click', swapCurrencies);
    prevChartBtn.addEventListener('click', showPreviousChart);
    nextChartBtn.addEventListener('click', showNextChart);
    refreshRatesBtn.addEventListener('click', loadAllData);
});

// Tüm verileri yükle
async function loadAllData() {
    try {
        showLoader();
        await Promise.all([
            fetchCurrentRates(),
            fetchGoldPrices(),
            loadHistoricalData()
        ]);
        updateRatesList();
        updateGoldPricesDisplay();
        updateChart();
        updateApiStatus(true);
    } catch (error) {
        console.error('Veri yüklenirken hata oluştu:', error);
        updateApiStatus(false);
        showError('Veriler yüklenirken hata oluştu. Lütfen daha sonra tekrar deneyin.');
    }
}

// Mevcut döviz kurlarını al
async function fetchCurrentRates() {
    try {
        // TRY bazlı kurları al
        const response = await fetch(`${CURRENCY_API_URL}TRY`);
        
        if (!response.ok) {
            throw new Error('Döviz API yanıt vermedi');
        }
        
        const data = await response.json();
        
        if (data && data.data) {
            currentRates = data.data;
            console.log('Güncel döviz kurları:', currentRates);
            return true;
        } else {
            throw new Error('Döviz API yanıtı beklenen formatta değil');
        }
    } catch (error) {
        console.error('Döviz kurları alınırken hata oluştu:', error);
        throw error;
    }
}

// Altın fiyatlarını al (TL bazında)
async function fetchGoldPrices() {
    try {
        const timestamp = new Date().getTime();
        const response = await fetch(`${GOLD_API_URL}?t=${timestamp}`);
        
        if (response.ok) {
            const data = await response.json();
            
            if (data) {
                // Gerçek altın fiyatlarını al
                goldPrices = {
                    gram: {
                        alis: parseFloat(data.GA.alis) || 5564.92,
                        satis: parseFloat(data.GA.satis) || 5828.93
                    },
                    ceyrek: {
                        alis: parseFloat(data.C.alis) || 8931.70,
                        satis: parseFloat(data.C.satis) || 9355.43
                    },
                    yarim: {
                        alis: parseFloat(data.Y.alis) || 17863.41,
                        satis: parseFloat(data.Y.satis) || 18710.86
                    },
                    tam: {
                        alis: parseFloat(data.G.alis) || 35726.81,
                        satis: parseFloat(data.G.satis) || 37421.72
                    }
                };
                
                console.log('Gerçek zamanlı altın fiyatları:', goldPrices);
                return true;
            }
        }
        
        throw new Error('Altın API yanıt vermedi');
    } catch (error) {
        console.error('Altın fiyatları alınırken hata:', error);
        
        // Fallback: Gerçek fiyatlar
        goldPrices = {
            gram: {
                alis: 5564.92,
                satis: 5828.93
            },
            ceyrek: {
                alis: 8931.70,
                satis: 9355.43
            },
            yarim: {
                alis: 17863.41,
                satis: 18710.86
            },
            tam: {
                alis: 35726.81,
                satis: 37421.72
            }
        };
        console.log('Fallback altın fiyatları:', goldPrices);
        return true;
    }
}

// Tarihsel verileri yükle
async function loadHistoricalData() {
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    const dateString = formatDate(thirtyDaysAgo) + '..' + formatDate(today);
    
    const promises = chartKeys.map(async (key) => {
        if (key === 'XAU/TRY') {
            // Altın için ayrı işlem
            await loadGoldHistoricalData();
            return;
        }
        
        const chart = chartData[key];
        try {
            const response = await fetch(
                `${HISTORICAL_API}/${dateString}?from=${chart.base}&to=${chart.target}`
            );
            
            if (response.ok) {
                const data = await response.json();
                if (data.rates) {
                    const rates = Object.entries(data.rates).map(([date, rate]) => ({
                        date,
                        value: rate[chart.target]
                    }));
                    
                    chart.data = rates.map(item => item.value);
                    chart.history = rates;
                }
            }
        } catch (error) {
            console.error(`Tarihsel veri alınırken hata (${key}):`, error);
            // Demo veri oluştur
            chart.data = generateDemoData(key, 30);
            chart.history = chart.data.map((value, index) => ({
                date: new Date(today.getTime() - (29 - index) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                value
            }));
        }
    });
    
    await Promise.all(promises);
}

// Altın tarihsel verilerini yükle
async function loadGoldHistoricalData() {
    const chart = chartData['XAU/TRY'];
    try {
        // Mevcut gram altın fiyatını kullanarak tarihsel veri oluştur
        const currentGoldPrice = goldPrices.gram ? goldPrices.gram.satis : 5828.93;
        chart.data = generateDemoData('XAU/TRY', 30, currentGoldPrice);
        const today = new Date();
        chart.history = chart.data.map((value, index) => ({
            date: new Date(today.getTime() - (29 - index) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            value
        }));
    } catch (error) {
        console.error('Altın tarihsel veri alınırken hata:', error);
        // Demo veri oluştur
        chart.data = generateDemoData('XAU/TRY', 30);
        const today = new Date();
        chart.history = chart.data.map((value, index) => ({
            date: new Date(today.getTime() - (29 - index) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            value
        }));
    }
}

// Tarih formatı
function formatDate(date) {
    return date.toISOString().split('T')[0];
}

// Demo veri oluştur
function generateDemoData(chartKey, days = 30, basePrice = null) {
    const baseValues = {
        'USD/TRY': 32.5,
        'EUR/TRY': 35.2,
        'EUR/USD': 1.08,
        'GBP/TRY': 41.1,
        'USD/JPY': 151.5,
        'XAU/TRY': basePrice || 5828.93
    };
    
    const baseValue = baseValues[chartKey] || 1;
    const data = [baseValue];
    let currentValue = baseValue;
    
    for (let i = 1; i < days; i++) {
        const changePercent = (Math.random() - 0.5) * 0.04;
        currentValue = currentValue * (1 + changePercent);
        data.push(parseFloat(currentValue.toFixed(4)));
    }
    
    return data;
}

// Grafiği başlat
function initializeChart() {
    const ctx = document.getElementById('financial-chart').getContext('2d');
    
    financialChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array.from({length: 30}, (_, i) => {
                const date = new Date();
                date.setDate(date.getDate() - (29 - i));
                return formatDate(date);
            }),
            datasets: [{
                label: '',
                data: [],
                borderColor: chartData[chartKeys[0]].color,
                backgroundColor: 'rgba(37, 99, 235, 0.05)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointRadius: 0,
                pointHoverRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(30, 41, 59, 0.9)',
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        maxTicksLimit: 6
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(226, 232, 240, 0.5)'
                    }
                }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            }
        }
    });
}

// Grafiği güncelle
function updateChart() {
    const currentKey = chartKeys[currentChartIndex];
    const chartInfo = chartData[currentKey];
    
    if (chartInfo.data && chartInfo.data.length > 0) {
        financialChart.data.datasets[0].data = chartInfo.data;
        financialChart.data.datasets[0].borderColor = chartInfo.color;
        financialChart.data.datasets[0].backgroundColor = hexToRgba(chartInfo.color, 0.05);
        
        // Tarih etiketlerini güncelle
        if (chartInfo.history && chartInfo.history.length > 0) {
            financialChart.data.labels = chartInfo.history.map(item => item.date);
        }
        
        financialChart.update();
        
        currentChartTitle.textContent = chartInfo.title;
        
        // Piyasa durumunu güncelle
        updateMarketStatus();
    }
}

// Piyasa durumunu güncelle
function updateMarketStatus() {
    const currentKey = chartKeys[currentChartIndex];
    const data = chartData[currentKey].data;
    
    if (data.length < 2) return;
    
    const currentVal = data[data.length - 1];
    const previousVal = data[data.length - 2];
    const change = currentVal - previousVal;
    const changePercent = (change / previousVal) * 100;
    
    currentValue.textContent = currentVal.toFixed(4);
    
    const isPositive = change >= 0;
    marketChange.textContent = (isPositive ? '+' : '') + changePercent.toFixed(2) + '%';
    marketChange.className = isPositive ? 'positive' : 'negative';
    
    // Son güncelleme zamanı
    lastUpdate.textContent = new Date().toLocaleTimeString('tr-TR');
}

// Döviz kurları listesini güncelle
function updateRatesList() {
    if (!currentRates || Object.keys(currentRates).length === 0) return;
    
    const majorCurrencies = [
        { symbol: 'USD', name: 'Amerikan Doları', flag: '🇺🇸' },
        { symbol: 'EUR', name: 'Euro', flag: '🇪🇺' },
        { symbol: 'GBP', name: 'İngiliz Sterlini', flag: '🇬🇧' },
        { symbol: 'JPY', name: 'Japon Yeni', flag: '🇯🇵' },
        { symbol: 'CHF', name: 'İsviçre Frangı', flag: '🇨🇭' },
        { symbol: 'CAD', name: 'Kanada Doları', flag: '🇨🇦' },
        { symbol: 'AUD', name: 'Avustralya Doları', flag: '🇦🇺' }
    ];
    
    let ratesHTML = '';
    
    majorCurrencies.forEach(currency => {
        if (currentRates[currency.symbol]) {
            const rate = currentRates[currency.symbol];
            ratesHTML += `
                <div class="rate-item">
                    <div class="rate-info">
                        <span class="rate-flag">${currency.flag}</span>
                        <div class="rate-details">
                            <div class="rate-symbol">${currency.symbol}/TRY</div>
                            <div class="rate-name">${currency.name}</div>
                        </div>
                    </div>
                    <div class="rate-values">
                        <div class="rate-price">${(1/rate).toFixed(4)} ₺</div>
                        <div class="rate-conversion">1 TRY = ${rate.toFixed(6)}</div>
                    </div>
                </div>
            `;
        }
    });
    
    ratesList.innerHTML = ratesHTML;
}

// Altın fiyatlarını göster
function updateGoldPricesDisplay() {
    if (!goldPrices || Object.keys(goldPrices).length === 0) return;
    
    const goldTypes = [
        { 
            type: 'Gram Altın', 
            weight: '1 gr', 
            key: 'gram'
        },
        { 
            type: 'Çeyrek Altın', 
            weight: '1.75 gr', 
            key: 'ceyrek'
        },
        { 
            type: 'Yarım Altın', 
            weight: '3.5 gr', 
            key: 'yarim'
        },
        { 
            type: 'Tam Altın', 
            weight: '7 gr', 
            key: 'tam'
        }
    ];
    
    let goldHTML = '';
    
    goldTypes.forEach((gold) => {
        const priceData = goldPrices[gold.key];
        if (priceData) {
            // Gerçek zamanlı değişim hesapla
            const lastPrice = lastGoldPrices[gold.key];
            let changePercent = 0;
            
            if (lastPrice) {
                changePercent = ((priceData.satis - lastPrice.satis) / lastPrice.satis) * 100;
            } else {
                // İlk yüklemede rastgele değişim
                changePercent = (Math.random() - 0.3) * 0.5;
            }
            
            const isPositive = changePercent >= 0;
            const changeIcon = isPositive ? 'fa-arrow-up' : 'fa-arrow-down';
            
            goldHTML += `
                <div class="gold-card" id="gold-${gold.key}">
                    <div class="gold-header">
                        <div class="gold-type">${gold.type}</div>
                        <div class="gold-weight">${gold.weight}</div>
                    </div>
                    <div class="gold-prices">
                        <div class="price-row">
                            <span class="price-label">Alış:</span>
                            <span class="price-value">${priceData.alis.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₺</span>
                        </div>
                        <div class="price-row">
                            <span class="price-label">Satış:</span>
                            <span class="price-value">${priceData.satis.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₺</span>
                        </div>
                    </div>
                    <div class="gold-change ${isPositive ? 'positive' : 'negative'}">
                        <i class="fas ${changeIcon}"></i>
                        ${isPositive ? '+' : ''}${changePercent.toFixed(2)}%
                    </div>
                </div>
            `;
            
            // Fiyat değişimi animasyonu
            if (lastPrice && priceData.satis !== lastPrice.satis) {
                setTimeout(() => {
                    const element = document.getElementById(`gold-${gold.key}`);
                    if (element) {
                        element.classList.add('price-update');
                        setTimeout(() => {
                            element.classList.remove('price-update');
                        }, 400);
                    }
                }, 100);
            }
            
            // Son fiyatı kaydet
            lastGoldPrices[gold.key] = {...priceData};
        }
    });
    
    goldPricesDiv.innerHTML = goldHTML;
}

// Grafik rotasyonunu başlat
function startChartRotation() {
    updateInterval = setInterval(() => {
        currentChartIndex = (currentChartIndex + 1) % chartKeys.length;
        updateChart();
    }, 10000); // 10 saniyede bir
}

// Önceki grafiği göster
function showPreviousChart() {
    currentChartIndex = (currentChartIndex - 1 + chartKeys.length) % chartKeys.length;
    updateChart();
    resetRotationTimer();
}

// Sonraki grafiği göster
function showNextChart() {
    currentChartIndex = (currentChartIndex + 1) % chartKeys.length;
    updateChart();
    resetRotationTimer();
}

// Rotasyon zamanlayıcısını sıfırla
function resetRotationTimer() {
    clearInterval(updateInterval);
    startChartRotation();
}

// Para birimi dönüştürme
async function convertCurrency() {
    const amount = parseFloat(amountInput.value);
    const fromCurrency = fromCurrencySelect.value;
    const toCurrency = toCurrencySelect.value;
    
    if (isNaN(amount) || amount <= 0) {
        showError('Lütfen geçerli bir miktar girin.');
        return;
    }
    
    if (fromCurrency === toCurrency) {
        showError('Kaynak ve hedef para birimleri aynı olamaz.');
        return;
    }
    
    try {
        let rate;
        
        if (fromCurrency === 'TRY') {
            // TRY'den diğer para birimlerine
            rate = currentRates[toCurrency];
            if (!rate) throw new Error('Kur bulunamadı');
        } else if (toCurrency === 'TRY') {
            // Diğer para birimlerinden TRY'ye
            rate = 1 / currentRates[fromCurrency];
            if (!rate) throw new Error('Kur bulunamadı');
        } else {
            // İki yabancı para birimi arasında
            const fromRate = currentRates[fromCurrency];
            const toRate = currentRates[toCurrency];
            if (!fromRate || !toRate) throw new Error('Kur bulunamadı');
            rate = toRate / fromRate;
        }
        
        const convertedAmount = amount * rate;
        
        // Sonucu göster
        resultDiv.style.display = 'block';
        resultDiv.innerHTML = `
            <i class="fas fa-check-circle" style="color: var(--success); margin-right: 10px;"></i>
            ${amount.toFixed(2)} ${fromCurrency} = 
            <span style="color: var(--primary);">${convertedAmount.toFixed(2)} ${toCurrency}</span>
        `;
        
    } catch (error) {
        console.error('Dönüşüm yapılırken hata oluştu:', error);
        showError('Dönüşüm yapılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
    }
}

// Para birimlerini değiştir
function swapCurrencies() {
    const fromValue = fromCurrencySelect.value;
    const toValue = toCurrencySelect.value;
    
    fromCurrencySelect.value = toValue;
    toCurrencySelect.value = fromValue;
}

// API durumunu güncelle
function updateApiStatus(online) {
    apiOnline = online;
    apiStatusDot.className = online ? 'status-dot' : 'status-dot offline';
    apiStatusText.textContent = `${online ? '' : 'Çevrimdışı'}`;
    apiStatusText.style.color = online ? 'var(--success)' : 'var(--danger)';
}

// Yükleniyor göster
function showLoader() {
    ratesList.innerHTML = `
        <div class="loader">
            <div class="spinner"></div>
        </div>
    `;
    
    goldPricesDiv.innerHTML = `
        <div class="loader">
            <div class="spinner"></div>
        </div>
    `;
}

// Hata mesajı göster
function showError(message) {
    resultDiv.style.display = 'block';
    resultDiv.style.borderLeftColor = 'var(--danger)';
    resultDiv.innerHTML = `
        <i class="fas fa-exclamation-circle" style="color: var(--danger); margin-right: 10px;"></i>
        ${message}
    `;
    
    setTimeout(() => {
        resultDiv.style.display = 'none';
        resultDiv.style.borderLeftColor = 'var(--primary)';
    }, 5000);
}

// Hex rengini rgba'ya çevir
function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}