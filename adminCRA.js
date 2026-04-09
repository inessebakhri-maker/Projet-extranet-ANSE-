// ==========================================
// ADMIN CRA - Gestion des CRA par l'admin
// ==========================================

const user = JSON.parse(localStorage.getItem("user"));
if (!user || user.role !== "admin") {
    window.location.href = "login.html";
}

document.getElementById("adminName").textContent = `Connecté : ${user.name}`;

let currentCRA = null;
let allCRAs = [];

// Charger la liste des employés pour le filtre
async function loadEmployees() {
    try {
        const response = await fetch('./data.json');
        const data = await response.json();
        
        const select = document.getElementById('filterEmployee');
        data.employees.forEach(emp => {
            const option = document.createElement('option');
            option.value = emp.id;
            option.textContent = emp.name;
            select.appendChild(option);
        });
    } catch (error) {
        console.error("Erreur chargement employés:", error);
    }
}

// Charger la liste des CRA
function loadCRAList() {
    // Récupérer tous les CRA du localStorage
    allCRAs = JSON.parse(localStorage.getItem('all_cras') || '[]');
    
    const filterEmployee = document.getElementById('filterEmployee').value;
    const filterMois = document.getElementById('filterMois').value;
    
    // Filtrer
    let filtered = allCRAs;
    if (filterEmployee !== 'all') {
        filtered = filtered.filter(cra => cra.employeeId == filterEmployee);
    }
    if (filterMois !== 'all') {
        filtered = filtered.filter(cra => cra.mois === filterMois);
    }
    
    // Trier par date (plus récent d'abord)
    filtered.sort((a, b) => new Date(b.dateCreation) - new Date(a.dateCreation));
    
    // Afficher
    const container = document.getElementById('craList');
    
    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-state">Aucun CRA trouvé</div>';
        return;
    }
    
    container.innerHTML = filtered.map(cra => `
        <div class="cra-card">
            <div class="cra-info">
                <h3>${cra.employeeName}</h3>
                <div class="cra-meta">
                    <span>📅 ${cra.mois}</span>
                    <span>🕐 ${formatDate(cra.dateCreation)}</span>
                </div>
            </div>
            <div class="cra-stats">
                <div class="number">${cra.totalJours}</div>
                <div class="label">jours travaillés</div>
            </div>
            <div class="cra-actions">
                <button class="btn-view" onclick="viewCRA(${cra.id})">
                    👁️ Voir
                </button>
                <button class="btn-download" onclick="downloadCRA(${cra.id})">
                    📥 Télécharger
                </button>
            </div>
        </div>
    `).join('');
}

// Visualiser un CRA
function viewCRA(craId) {
    currentCRA = allCRAs.find(c => c.id === craId);
    if (!currentCRA) return;
    
    const viewer = document.getElementById('pdfViewer');
    viewer.src = currentCRA.pdfData;
    
    document.getElementById('viewModal').classList.add('show');
}

// Télécharger le CRA actuel
function downloadCRA(craId) {
    const cra = allCRAs.find(c => c.id === craId);
    if (!cra) return;
    
    // Créer un lien de téléchargement
    const link = document.createElement('a');
    link.href = cra.pdfData;
    link.download = `CRA_${cra.employeeName}_${cra.mois}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function downloadCurrentCRA() {
    if (currentCRA) {
        downloadCRA(currentCRA.id);
    }
}

// Fermer le modal
function closeViewModal() {
    document.getElementById('viewModal').classList.remove('show');
    document.getElementById('pdfViewer').src = '';
}

// Formatage date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function logout() {
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    loadEmployees();
    loadCRAList();
});