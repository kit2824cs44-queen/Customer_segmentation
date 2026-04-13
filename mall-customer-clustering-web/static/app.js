let currentChart = null;

const colorPalette = [
    '#38bdf8', // Light Blue
    '#f472b6', // Pink
    '#34d399', // Green
    '#fbbf24', // Yellow
    '#a78bfa', // Purple
    '#fb7185', // Rose
    '#2dd4bf', // Teal
    '#818cf8', // Indigo
    '#e879f9', // Fuchsia
    '#f87171'  // Red
];

document.getElementById('clusterForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('dashboard').classList.add('hidden');
    
    try {
        const response = await fetch('/api/cluster', {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to fetch');
        }
        
        const data = await response.json();
        renderDashboard(data);
    } catch (error) {
        alert("Error clustering data: " + error.message);
        document.getElementById('loading').classList.add('hidden');
    }
});

function renderDashboard(data) {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    
    // Update top metrics
    document.getElementById('silhouette_score').textContent = data.silhouette_score.toFixed(3);
    document.getElementById('total_customers').textContent = data.total_customers.toLocaleString();
    
    renderChart(data);
    renderPersonas(data);
}

function renderChart(data) {
    const ctx = document.getElementById('clusterChart').getContext('2d');
    
    if (currentChart) {
        currentChart.destroy();
    }
    
    // Group points by cluster
    const datasets = [];
    const numClusters = data.personas.length;
    
    for (let i = 0; i < numClusters; i++) {
        const clusterPoints = data.points.filter(p => p.cluster === i);
        datasets.push({
            label: `Cluster ${i}`,
            data: clusterPoints,
            backgroundColor: colorPalette[i % colorPalette.length] + '80', // Add opacity
            borderColor: colorPalette[i % colorPalette.length],
            borderWidth: 1,
            pointRadius: 6,
            pointHoverRadius: 8
        });
    }

    currentChart = new Chart(ctx, {
        type: 'scatter',
        data: { datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#f8fafc' }
                },
                tooltip: {
                    callbacks: {
                        label: function(ctx) {
                            const pt = ctx.raw;
                            return `Customer ${pt.id} | Age: ${pt.age} | Income: ₹${pt.x}k | Splend Score: ${pt.y}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Annual Income (k₹)',
                        color: '#94a3b8'
                    },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: '#94a3b8' }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Spending Score (1-100)',
                        color: '#94a3b8'
                    },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: '#94a3b8' }
                }
            }
        }
    });
}

function renderPersonas(data) {
    const container = document.getElementById('personasContainer');
    container.innerHTML = ''; // clear existing
    
    data.personas.forEach((persona, index) => {
        const color = colorPalette[index % colorPalette.length];
        
        const card = document.createElement('div');
        card.className = 'persona-card glass-panel';
        card.style.setProperty('--card-color', color);
        
        card.innerHTML = `
            <div class="persona-header">
                <h3>Cluster ${persona.cluster}</h3>
                <span class="persona-badge" style="color: ${color}; background: ${color}20">${persona.count} Customers</span>
            </div>
            <p class="persona-desc">${persona.description}</p>
            <div class="persona-stats">
                <div class="stat-item">
                    <span class="stat-label">Avg Age</span>
                    <span class="stat-value">${persona.avg_age}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Avg Income</span>
                    <span class="stat-value">₹${persona.avg_income}k</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Avg Spend Score</span>
                    <span class="stat-value">${persona.avg_score}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">% of Total</span>
                    <span class="stat-value">${Math.round((persona.count / data.total_customers) * 100)}%</span>
                </div>
            </div>
        `;
        
        container.appendChild(card);
    });
}

// Dashboard starts visible with 0s
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('dashboard').classList.remove('hidden');
});
