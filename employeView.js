// ==========================================
// VARIABLES GLOBALES
// ==========================================
const user = JSON.parse(localStorage.getItem("user"));
if (!user || user.role !== "admin") {
    window.location.href = "login.html";
}

const urlParams = new URLSearchParams(window.location.search);
const employeeId = parseInt(urlParams.get('id'));

if (!employeeId) {
    alert("Aucun employé sélectionné");
    window.location.href = "adminRH.html";
}

let currentEmployee = null;
let currentLeaves = [];
let currentPayrolls = [];
let currentCRA = [];
let currentMessages = [];

// Variables pour le calendrier
let currentCalendarDate = new Date();
const moisNomsComplet = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const joursSemaine = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

// Documents
let currentDocuments = {
    admin: [],
    employee: []
};
let selectedFile = null;

// Codes couleur pour les congés (correspondent au craForm)
const LEAVE_TYPES = {
    'Congé payé': { color: 'conge-paye', label: 'Congé payé' },
    'Congé sans solde': { color: 'conge-sans-solde', label: 'Congé sans solde' },
    'RTT': { color: 'rtt', label: 'RTT' },
    'Congé maladie': { color: 'maladie', label: 'Maladie' },
    'Formation': { color: 'formation', label: 'Formation' },
    'Autre': { color: 'autre', label: 'Autre' }
};

// ==========================================
// INITIALISATION
// ==========================================
document.addEventListener('DOMContentLoaded', async function() {
    console.log("Initialisation employeView...");
    
    try {
        document.getElementById("adminName").textContent = user.name || "Admin";
        
        // Charger les données
        await dataService.chargerDonnees();
        
        // Récupérer l'employé
        currentEmployee = dataService.getEmploye(employeeId);
        
        if (!currentEmployee) {
            throw new Error("Employé non trouvé");
        }
        
        // Initialiser les filtres d'années
        initializeYearFilters();
        
        // Afficher les données
        displayEmployeeInfo();
        displayStats();
        
        // Charger les données des onglets
        await loadAllData();
        
        // Afficher le premier onglet (congés)
        updateLeavesCalendar();
        
        // Masquer loading, afficher contenu
        document.getElementById("loadingState").classList.add("hidden");
        document.getElementById("mainContent").classList.remove("hidden");
        
        setupTabs();
        
        console.log("Initialisation terminée");
        
    } catch (error) {
        console.error("Erreur:", error);
        document.getElementById("loadingState").innerHTML = `
            <div style="color: #ef4444; padding: 20px;">
                <i class="fas fa-exclamation-circle" style="font-size: 48px;"></i>
                <h3>Erreur de chargement</h3>
                <p>${error.message}</p>
                <button onclick="window.location.href='adminRH.html'" class="btn-back" style="margin-top: 20px;">
                    Retour au dashboard
                </button>
            </div>
        `;
    }
});

// ==========================================
// CHARGEMENT DES DONNÉES
// ==========================================
async function loadAllData() {
    // Charger les congés depuis toutes les sources
    const allLeaves = [
        ...(dataService.data.leaves || []),
        ...(JSON.parse(localStorage.getItem('all_leaves') || '[]')),
        ...(JSON.parse(localStorage.getItem(`leaves_employee_${employeeId}`) || '[]'))
    ];
    
    currentLeaves = allLeaves.filter(l => 
        l.employeeId === employeeId || l.employee === currentEmployee.name
    );
    
    // Dédupliquer par ID
    currentLeaves = currentLeaves.filter((leave, index, self) => 
        index === self.findIndex(l => l.id === leave.id)
    );
    
    // Charger les fiches de paie
    const allPayrolls = dataService.data.payrolls || [];
    currentPayrolls = allPayrolls.filter(p => 
        p.employeeId === employeeId || p.employee === currentEmployee.name
    );
    
    // Charger les CRA
    const allCRAs = JSON.parse(localStorage.getItem('all_cras') || '[]');
    currentCRA = allCRAs.filter(c => c.employeeId === employeeId);
    
    // Charger les messages
    loadMessages();
}

function initializeYearFilters() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear - 2; y <= currentYear + 1; y++) {
        years.push(y);
    }
    
    const createOptions = (selectId) => {
        const select = document.getElementById(selectId);
        if (!select) return;
        select.innerHTML = years.map(y => 
            `<option value="${y}" ${y === currentYear ? 'selected' : ''}>${y}</option>`
        ).join('');
    };
    
    createOptions('leavesYearFilter');
    createOptions('payrollsYearFilter');
    createOptions('craYearFilter');
}

// ==========================================
// AFFICHAGE INFORMATIONS EMPLOYÉ
// ==========================================
function displayEmployeeInfo() {
    const initials = currentEmployee.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    
    document.getElementById("employeeInitials").textContent = initials;
    document.getElementById("employeeFullName").textContent = currentEmployee.name;
    document.getElementById("breadcrumbName").textContent = currentEmployee.name;
    document.getElementById("employeePoste").textContent = currentEmployee.poste;
    document.getElementById("employeeDept").textContent = currentEmployee.departement;
    document.getElementById("employeeId").textContent = `ID: #${currentEmployee.id}`;
    
    // Informations détaillées avec boutons d'édition
    document.getElementById("infoName").innerHTML = createEditableField('name', currentEmployee.name);
    document.getElementById("infoEmail").innerHTML = createEditableField('email', currentEmployee.email);
    document.getElementById("infoPhone").innerHTML = createEditableField('telephone', currentEmployee.telephone || "Non renseigné");
    document.getElementById("infoPoste").innerHTML = createEditableField('poste', currentEmployee.poste);
    document.getElementById("infoDept").innerHTML = createEditableField('departement', currentEmployee.departement);
    document.getElementById("infoSalaire").innerHTML = createEditableField('salaire', `${(currentEmployee.salaire || 0).toLocaleString()} €`, 'number');
    document.getElementById("infoEntryDate").innerHTML = createEditableField('dateEntree', formatDate(currentEmployee.dateEntree), 'date');
    
    // Nom dans le chat
    const chatNameEl = document.getElementById("chatEmployeeName");
    if (chatNameEl) chatNameEl.textContent = currentEmployee.name;
}
// ==========================================
// FONCTIONS D'ÉDITION DES CHAMPS
// ==========================================
function createEditableField(field, value, type = 'text') {
    return `
        <span id="display-${field}">${value}</span>
        <button onclick="enableEdit('${field}', '${type}')" class="btn-edit" title="Modifier">
            <i class="fas fa-pen"></i>
        </button>
    `;
}

function enableEdit(field, type) {
    const displayEl = document.getElementById(`display-${field}`);
    const currentValue = displayEl.textContent.replace(' €', '').replace('Non renseigné', '');
    
    // Créer le champ d'édition
    let inputHTML = '';
    if (type === 'date') {
        inputHTML = `<input type="date" id="edit-${field}" value="${currentValue}" class="edit-input">`;
    } else if (type === 'number') {
        inputHTML = `<input type="number" id="edit-${field}" value="${parseInt(currentValue) || 0}" class="edit-input">`;
    } else {
        inputHTML = `<input type="text" id="edit-${field}" value="${currentValue}" class="edit-input">`;
    }
    
    displayEl.parentElement.innerHTML = `
        ${inputHTML}
        <button onclick="saveField('${field}', '${type}')" class="btn-save" title="Enregistrer">
            <i class="fas fa-check"></i>
        </button>
        <button onclick="cancelEdit('${field}', '${currentValue}', '${type}')" class="btn-cancel" title="Annuler">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Focus sur l'input
    setTimeout(() => document.getElementById(`edit-${field}`).focus(), 100);
}

async function saveField(field, type) {
    const input = document.getElementById(`edit-${field}`);
    let value = input.value;
    
    if (type === 'number') {
        value = parseInt(value) || 0;
    }
    
    try {
        // Mettre à jour via le service
        await dataService.modifierEmploye(employeeId, { [field]: value });
        
        // Mettre à jour l'affichage local
        currentEmployee[field] = value;
        
        // Rafraîchir l'affichage
        displayEmployeeInfo();
        showNotification(`${field} mis à jour avec succès`, 'success');
        
    } catch (error) {
        showNotification(`Erreur: ${error.message}`, 'error');
    }
}

function cancelEdit(field, originalValue, type) {
    const displayEl = document.getElementById(`display-${field}`);
    if (displayEl) {
        let displayValue = originalValue;
        if (field === 'salaire') displayValue += ' €';
        displayEl.parentElement.innerHTML = createEditableField(field, displayValue, type);
    }
}

function displayStats() {
    const currentYear = new Date().getFullYear();
    
    const yearLeaves = currentLeaves.filter(l => {
        const leaveYear = l.annee || new Date(l.dateDebut || l.dateStart).getFullYear();
        return leaveYear === currentYear;
    });
    
    document.getElementById("statLeaves").textContent = yearLeaves.length;
    document.getElementById("statCRA").textContent = currentCRA.length;
    document.getElementById("statPayrolls").textContent = currentPayrolls.length;
}

// ==========================================
// ONGLET CONGÉS - CALENDRIER MOIS PAR MOIS
// ==========================================
function updateLeavesCalendar() {
    const year = parseInt(document.getElementById('leavesYearFilter').value) || new Date().getFullYear();
    const listContainer = document.getElementById('employeeLeavesList');
    
    if (!listContainer) return;
    
    // Mettre à jour le titre du mois affiché
    const monthTitle = document.getElementById('currentCalendarMonth');
    if (monthTitle) {
        monthTitle.textContent = `${moisNomsComplet[currentCalendarDate.getMonth()]} ${currentCalendarDate.getFullYear()}`;
    }
    
    // Afficher la liste des demandes de l'année sélectionnée (EN ÉVIDENCE EN HAUT)
    const yearLeaves = currentLeaves.filter(l => {
        const leaveYear = l.annee || new Date(l.dateDebut || l.dateStart).getFullYear();
        return leaveYear === year;
    }).sort((a, b) => new Date(b.dateDebut || b.dateStart) - new Date(a.dateDebut || b.dateStart));
    
    if (yearLeaves.length === 0) {
        listContainer.innerHTML = '<div class="empty-message">Aucune demande de congé pour cette année</div>';
    } else {
        listContainer.innerHTML = yearLeaves.map(leave => {
            const typeInfo = LEAVE_TYPES[leave.type] || LEAVE_TYPES['Autre'];
            const statusClass = leave.status === 'En attente' ? 'pending' : 
                               leave.status === 'Validée' ? 'approved' : 'rejected';
            
            return `
                <div class="item-row leave-item">
                    <div class="item-info">
                        <strong style="color: var(--color-1);">${leave.type}</strong>
                        <span>
                            ${formatDate(leave.dateDebut || leave.dateStart)} au ${formatDate(leave.dateFin || leave.dateEnd)} 
                            (${leave.nbJours || leave.days || '?'} jours)
                        </span>
                        <span style="display: block; margin-top: 4px;">
                            <span class="status-badge status-${statusClass}">${leave.status}</span>
                        </span>
                    </div>
                    <div class="item-actions">
                        ${leave.pdfEmployee || leave.pdfFinal ? `
                            <button class="btn-icon-small" onclick="viewLeavePDF(${leave.id})" title="Voir le PDF">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn-icon-small" onclick="downloadLeavePDF(${leave.id})" title="Télécharger">
                                <i class="fas fa-download"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // Générer le calendrier du mois courant
    generateSingleMonthCalendar();
}

function generateSingleMonthCalendar() {
    const container = document.getElementById('leavesCalendar');
    if (!container) return;
    
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    // Ajuster pour commencer par lundi (0 = lundi, 6 = dimanche)
    let startingDay = firstDay.getDay() - 1;
    if (startingDay < 0) startingDay = 6;
    
    // Trouver les congés de ce mois
    const monthLeaves = currentLeaves.filter(l => {
        const start = new Date(l.dateDebut || l.dateStart);
        const end = new Date(l.dateFin || l.dateEnd);
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);
        return start <= monthEnd && end >= monthStart;
    });
    
    let html = '';
    
    // En-têtes des jours
    joursSemaine.forEach(jour => {
        html += `<div class="calendar-header-cell">${jour}</div>`;
    });
    
    // Jours vides avant le 1er du mois
    for (let i = 0; i < startingDay; i++) {
        html += '<div class="calendar-day-cell empty"></div>';
    }
    
    // Jours du mois
    const today = new Date();
    for (let d = 1; d <= daysInMonth; d++) {
        const currentDate = new Date(year, month, d);
        const dayOfWeek = currentDate.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const isToday = today.getDate() === d && today.getMonth() === month && today.getFullYear() === year;
        
        // Trouver si ce jour est un congé
        let leaveClass = '';
        let leaveTypes = [];
        
        for (let leave of monthLeaves) {
            const start = new Date(leave.dateDebut || leave.dateStart);
            const end = new Date(leave.dateFin || leave.dateEnd);
            
            if (currentDate >= start && currentDate <= end) {
                const typeInfo = LEAVE_TYPES[leave.type] || LEAVE_TYPES['Autre'];
                leaveClass = typeInfo.color;
                leaveTypes.push(leave.type);
            }
        }
        
        const classes = ['calendar-day-cell'];
        if (isWeekend) classes.push('weekend');
        if (isToday) classes.push('today');
        if (leaveClass) classes.push(leaveClass);
        
        const indicators = leaveTypes.length > 0 
            ? `<div class="leave-indicator" style="background: var(--color-1);"></div>` 
            : '';
        
        html += `
            <div class="${classes.join(' ')}" title="${leaveTypes.join(', ') || ''}">
                <span class="day-number">${d}</span>
                ${indicators}
            </div>
        `;
    }
    
    container.innerHTML = html;
}

function changeCalendarMonth(direction) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + direction);
    generateSingleMonthCalendar();
    
    // Mettre à jour le titre
    const monthTitle = document.getElementById('currentCalendarMonth');
    if (monthTitle) {
        monthTitle.textContent = `${moisNomsComplet[currentCalendarDate.getMonth()]} ${currentCalendarDate.getFullYear()}`;
    }
}

function generateMonthCalendar(month, year, monthName) {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay() || 7; // 1 = Lundi, 7 = Dimanche
    
    // Trouver les congés de ce mois
    const monthLeaves = currentLeaves.filter(l => {
        const start = new Date(l.dateDebut || l.dateStart);
        const end = new Date(l.dateFin || l.dateEnd);
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);
        return start <= monthEnd && end >= monthStart;
    });
    
    let daysHTML = '';
    let dayCount = 1;
    
    // Jours vides avant le 1er du mois
    for (let i = 1; i < startingDay; i++) {
        daysHTML += '<div class="day-cell"></div>';
    }
    
    // Jours du mois
    for (let d = 1; d <= daysInMonth; d++) {
        const currentDate = new Date(year, month, d);
        const dayOfWeek = currentDate.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        
        // Trouver si ce jour est un congé
        let leaveClass = '';
        let leaveType = '';
        
        for (let leave of monthLeaves) {
            const start = new Date(leave.dateDebut || leave.dateStart);
            const end = new Date(leave.dateFin || leave.dateEnd);
            
            if (currentDate >= start && currentDate <= end) {
                const typeInfo = LEAVE_TYPES[leave.type] || LEAVE_TYPES['Autre'];
                leaveClass = typeInfo.color;
                leaveType = leave.type;
                break;
            }
        }
        
        const classes = ['day-cell'];
        if (!isWeekend) classes.push('active');
        if (leaveClass) classes.push(leaveClass);
        
        daysHTML += `<div class="${classes.join(' ')}" title="${leaveType || ''}">${d}</div>`;
    }
    
    return `
        <div class="month-box">
            <div class="month-name">${monthName}</div>
            <div class="month-days">
                ${daysHTML}
            </div>
        </div>
    `;
}

// ==========================================
// ONGLET FICHES DE PAIE
// ==========================================
function updatePayrollsList() {
    const year = parseInt(document.getElementById('payrollsYearFilter').value) || new Date().getFullYear();
    const container = document.getElementById('payrollsList');
    
    if (!container) return;
    
    const yearPayrolls = currentPayrolls.filter(p => {
        const payrollYear = p.annee || new Date(p.dateEmission).getFullYear();
        return payrollYear === year;
    }).sort((a, b) => new Date(b.dateEmission) - new Date(a.dateEmission));
    
    if (yearPayrolls.length === 0) {
        container.innerHTML = '<div class="empty-message">Aucune fiche de paie pour cette année</div>';
    } else {
        container.innerHTML = yearPayrolls.map(payroll => `
            <div class="item-row payroll-item">
                <div class="item-info">
                    <strong style="color: #10b981;">Fiche de paie - ${payroll.month || payroll.mois + ' ' + payroll.annee}</strong>
                    <span>Salaire net: ${(payroll.salaireNet || 0).toLocaleString()}€ | Brut: ${(payroll.salaireBrut || 0).toLocaleString()}€</span>
                    <span style="display: block; margin-top: 4px; color: #6b7280; font-size: 12px;">
                        Émise le ${formatDate(payroll.dateEmission)}
                    </span>
                </div>
                <div class="item-actions">
                    <button class="btn-icon-small" onclick="viewPayrollPDF(${payroll.id})" title="Voir" style="background: #10b981;">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon-small" onclick="downloadPayrollPDF(${payroll.id})" title="Télécharger" style="background: #10b981;">
                        <i class="fas fa-download"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }
}

// ==========================================
// ONGLET CRA
// ==========================================
function updateCRAList() {
    const year = parseInt(document.getElementById('craYearFilter').value) || new Date().getFullYear();
    const container = document.getElementById('craEmployeeList');
    
    if (!container) return;
    
    const yearCRA = currentCRA.filter(c => c.annee === year)
        .sort((a, b) => new Date(b.dateCreation) - new Date(a.dateCreation));
    
    if (yearCRA.length === 0) {
        container.innerHTML = '<div class="empty-message">Aucun CRA soumis pour cette année</div>';
    } else {
        container.innerHTML = yearCRA.map(cra => `
            <div class="item-row cra-item">
                <div class="item-info">
                    <strong style="color: #3b82f6;">📋 CRA ${cra.mois} ${cra.annee || ''}</strong>
                    <span>Soumis le ${formatDate(cra.dateCreation)} | ${cra.totalJours} jours travaillés</span>
                    ${cra.societe ? `<span style="display: block; color: #6b7280; font-size: 12px;">🏢 ${cra.societe}</span>` : ''}
                    ${cra.projet ? `<span style="display: block; color: #6b7280; font-size: 12px;">📁 ${cra.projet}</span>` : ''}
                </div>
                <div class="item-actions">
                    <button class="btn-icon-small" onclick="viewCRA(${cra.id})" title="Voir" style="background: #3b82f6;">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon-small" onclick="downloadCRA(${cra.id})" title="Télécharger" style="background: #3b82f6;">
                        <i class="fas fa-download"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }
}

// ==========================================
// ONGLET MESSAGES / CHAT
// ==========================================
function loadMessages() {
    const messages = JSON.parse(localStorage.getItem(`chat_${user.id}_${employeeId}`) || '[]');
    currentMessages = messages;
    displayMessages();
}

function displayMessages() {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    
    if (currentMessages.length === 0) {
        container.innerHTML = '<div class="empty-message" style="background: transparent;">Aucun message. Commencez la conversation !</div>';
    } else {
        container.innerHTML = currentMessages.map(msg => `
            <div class="message ${msg.sender === 'admin' ? 'admin' : 'employee'}">
                <div>${msg.text}</div>
                <div class="message-time">${formatDate(msg.timestamp)}</div>
            </div>
        `).join('');
        
        // Scroll vers le bas
        container.scrollTop = container.scrollHeight;
    }
}

function sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    
    if (!text) return;
    
    const message = {
        id: Date.now(),
        sender: 'admin',
        text: text,
        timestamp: new Date().toISOString()
    };
    
    currentMessages.push(message);
    
    // Sauvegarder dans localStorage (conversation admin -> employé)
    localStorage.setItem(`chat_${user.id}_${employeeId}`, JSON.stringify(currentMessages));
    localStorage.setItem(`chat_${employeeId}_${user.id}`, JSON.stringify(currentMessages));
    
    // Notification pour l'employé
    const notifications = JSON.parse(localStorage.getItem(`notifications_${employeeId}`) || '[]');
    notifications.push({
        id: Date.now(),
        type: 'message',
        from: user.name,
        text: text,
        timestamp: new Date().toISOString(),
        read: false
    });
    localStorage.setItem(`notifications_${employeeId}`, JSON.stringify(notifications));
    
    input.value = '';
    displayMessages();
}

function handleEnterKey(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

// ==========================================
// ACTIONS PDF
// ==========================================
function viewLeavePDF(leaveId) {
    const leave = currentLeaves.find(l => l.id === leaveId);
    if (!leave || (!leave.pdfEmployee && !leave.pdfFinal)) return;
    
    const pdfData = leave.pdfFinal || leave.pdfEmployee;
    openPDFViewer(pdfData, `Congé - ${leave.type}`);
}

function downloadLeavePDF(leaveId) {
    const leave = currentLeaves.find(l => l.id === leaveId);
    if (!leave || (!leave.pdfEmployee && !leave.pdfFinal)) return;
    
    const pdfData = leave.pdfFinal || leave.pdfEmployee;
    downloadPDF(pdfData, `Conge_${currentEmployee.name}_${leave.type}.pdf`);
}

function viewPayrollPDF(payrollId) {
    // Simulation - à adapter selon votre système de stockage
    alert('Visionneuse PDF - Fiche de paie #' + payrollId);
}

function downloadPayrollPDF(payrollId) {
    const payroll = currentPayrolls.find(p => p.id === payrollId);
    if (!payroll) return;
    
    // Simulation - à adapter
    alert('Téléchargement fiche de paie: ' + (payroll.fichier || 'fiche_paie.pdf'));
}

function viewCRA(craId) {
    const cra = currentCRA.find(c => c.id === craId);
    if (!cra || !cra.pdfData) return;
    
    openPDFViewer(cra.pdfData, `CRA - ${cra.mois} ${cra.annee || ''}`);
}

function downloadCRA(craId) {
    const cra = currentCRA.find(c => c.id === craId);
    if (!cra || !cra.pdfData) return;
    
    downloadPDF(cra.pdfData, `CRA_${cra.employeeName}_${cra.mois}_${cra.annee || ''}.pdf`);
}

function openPDFViewer(pdfData, title) {
    const newWindow = window.open('', '_blank');
    newWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>${title}</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { 
                    font-family: 'Segoe UI', sans-serif;
                    background: #1a1a1a; 
                    min-height: 100vh;
                    display: flex;
                    flex-direction: column;
                }
                .toolbar {
                    background: #24638c;
                    color: white;
                    padding: 15px 30px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .toolbar h1 { font-size: 18px; font-weight: 500; }
                .btn-download {
                    background: #32dad7;
                    color: #1a1a1a;
                    border: none;
                    padding: 10px 20px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: 600;
                }
                .content {
                    flex: 1;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    padding: 20px;
                }
                iframe { 
                    width: 100%; 
                    max-width: 800px;
                    height: 90vh; 
                    border: none;
                    background: white;
                    box-shadow: 0 10px 40px rgba(0,0,0,0.5);
                }
            </style>
        </head>
        <body>
            <div class="toolbar">
                <h1>${title}</h1>
                <button class="btn-download" onclick="download()">📥 Télécharger</button>
            </div>
            <div class="content">
                <iframe src="${pdfData}"></iframe>
            </div>
            <script>
                function download() {
                    const link = document.createElement('a');
                    link.href = '${pdfData}';
                    link.download = '${title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf';
                    link.click();
                }
            </script>
        </body>
        </html>
    `);
}

function downloadPDF(pdfData, filename) {
    const link = document.createElement('a');
    link.href = pdfData;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ==========================================
// SUPPRESSION EMPLOYÉ
// ==========================================
function confirmDeleteEmployee() {
    document.getElementById('deleteEmployeeName').textContent = currentEmployee.name;
    document.getElementById('deleteModal').classList.add('show');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('show');
}

async function executeDeleteEmployee() {
    try {
        await dataService.supprimerEmploye(employeeId);
        
        // Nettoyer localStorage
        localStorage.removeItem(`cra_employee_${employeeId}`);
        localStorage.removeItem(`leaves_employee_${employeeId}`);
        localStorage.removeItem(`notifications_${employeeId}`);
        localStorage.removeItem(`chat_${user.id}_${employeeId}`);
        
        showNotification("Employé supprimé avec succès", "success");
        
        setTimeout(() => {
            window.location.href = "adminRH.html";
        }, 1500);
        
    } catch (error) {
        showNotification("Erreur: " + error.message, "error");
    }
}
// ==========================================
// ONGLET DOCUMENTS
// ==========================================
function loadDocuments() {
    // Charger depuis localStorage
    const adminDocs = JSON.parse(localStorage.getItem(`documents_admin_${employeeId}`) || '[]');
    const employeeDocs = JSON.parse(localStorage.getItem(`documents_employee_${employeeId}`) || '[]');
    
    currentDocuments.admin = adminDocs;
    currentDocuments.employee = employeeDocs;
    
    displayDocuments();
}

function displayDocuments() {
    const adminContainer = document.getElementById('adminDocumentsList');
    const employeeContainer = document.getElementById('employeeDocumentsList');
    
    if (adminContainer) {
        if (currentDocuments.admin.length === 0) {
            adminContainer.innerHTML = '<div class="empty-message">Aucun document administratif déposé</div>';
        } else {
            adminContainer.innerHTML = currentDocuments.admin.map(doc => createDocumentCard(doc, 'admin')).join('');
        }
    }
    
    if (employeeContainer) {
        if (currentDocuments.employee.length === 0) {
            employeeContainer.innerHTML = '<div class="empty-message">Aucun justificatif déposé par l\'employé</div>';
        } else {
            employeeContainer.innerHTML = currentDocuments.employee.map(doc => createDocumentCard(doc, 'employee')).join('');
        }
    }
}

function createDocumentCard(doc, source) {
    const typeIcons = {
        contrat: 'fa-file-contract',
        avenant: 'fa-file-signature',
        attestation: 'fa-certificate',
        fiche_poste: 'fa-clipboard-list',
        reglement: 'fa-book',
        autre: 'fa-file',
        justificatif: 'fa-file-medical'
    };
    
    const typeLabels = {
        contrat: 'Contrat',
        avenant: 'Avenant',
        attestation: 'Attestation',
        fiche_poste: 'Fiche de poste',
        reglement: 'Règlement',
        autre: 'Document',
        justificatif: 'Justificatif'
    };
    
    const fileExtension = doc.filename.split('.').pop().toLowerCase();
    let fileClass = 'other';
    if (fileExtension === 'pdf') fileClass = 'pdf';
    else if (['doc', 'docx'].includes(fileExtension)) fileClass = 'word';
    else if (['jpg', 'jpeg', 'png'].includes(fileExtension)) fileClass = 'image';
    
    const iconClass = typeIcons[doc.type] || 'fa-file';
    const typeLabel = typeLabels[doc.type] || 'Document';
    
    return `
        <div class="document-card ${fileClass}" onclick="viewDocument('${doc.id}', '${source}')">
            <div class="document-icon">
                <i class="fas ${iconClass}"></i>
            </div>
            <div class="document-info">
                <span class="document-type-badge ${doc.type}">${typeLabel}</span>
                <div class="document-name">${doc.name}</div>
                <div class="document-meta">
                    ${formatDate(doc.date)} • ${(doc.size / 1024).toFixed(1)} Ko
                </div>
            </div>
            <div class="document-actions" onclick="event.stopPropagation()">
                <button class="btn-icon-action" onclick="downloadDocument('${doc.id}', '${source}')" title="Télécharger">
                    <i class="fas fa-download"></i>
                </button>
                ${source === 'admin' ? `
                <button class="btn-icon-action" onclick="deleteDocument('${doc.id}')" title="Supprimer" style="color: #ef4444;">
                    <i class="fas fa-trash"></i>
                </button>
                ` : ''}
            </div>
        </div>
    `;
}

function showUploadDocumentModal(source) {
    selectedFile = null;
    document.getElementById('documentType').value = 'contrat';
    document.getElementById('documentName').value = '';
    document.getElementById('selectedFileName').classList.remove('show');
    document.getElementById('documentFile').value = '';
    document.getElementById('uploadDocumentModal').classList.add('show');
}

function closeUploadDocumentModal() {
    document.getElementById('uploadDocumentModal').classList.remove('show');
    selectedFile = null;
}

function handleFileSelect(input) {
    if (input.files && input.files[0]) {
        selectedFile = input.files[0];
        const fileNameDisplay = document.getElementById('selectedFileName');
        fileNameDisplay.textContent = `📄 ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} Ko)`;
        fileNameDisplay.classList.add('show');
    }
}

function uploadDocument() {
    if (!selectedFile) {
        showNotification('Veuillez sélectionner un fichier', 'error');
        return;
    }
    
    const type = document.getElementById('documentType').value;
    const name = document.getElementById('documentName').value || selectedFile.name;
    
    // Lire le fichier comme base64
    const reader = new FileReader();
    reader.onload = function(e) {
        const doc = {
            id: Date.now().toString(),
            type: type,
            name: name,
            filename: selectedFile.name,
            size: selectedFile.size,
            data: e.target.result,
            date: new Date().toISOString(),
            uploadedBy: user.id
        };
        
        currentDocuments.admin.push(doc);
        localStorage.setItem(`documents_admin_${employeeId}`, JSON.stringify(currentDocuments.admin));
        
        showNotification('Document déposé avec succès', 'success');
        closeUploadDocumentModal();
        displayDocuments();
        
        // Notifier l'employé
        const notifications = JSON.parse(localStorage.getItem(`notifications_${employeeId}`) || '[]');
        notifications.push({
            id: Date.now(),
            type: 'document',
            message: `Nouveau document déposé : ${name}`,
            documentId: doc.id,
            date: new Date().toISOString(),
            read: false
        });
        localStorage.setItem(`notifications_${employeeId}`, JSON.stringify(notifications));
    };
    
    reader.readAsDataURL(selectedFile);
}

function viewDocument(docId, source) {
    const docs = source === 'admin' ? currentDocuments.admin : currentDocuments.employee;
    const doc = docs.find(d => d.id === docId);
    
    if (!doc) return;
    
    // Ouvrir dans nouvelle fenêtre
    const newWindow = window.open('', '_blank');
    const fileExtension = doc.filename.split('.').pop().toLowerCase();
    
    if (fileExtension === 'pdf') {
        newWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>${doc.name}</title>
                <style>
                    body { margin: 0; background: #1a1a1a; min-height: 100vh; }
                    iframe { width: 100%; height: 100vh; border: none; }
                </style>
            </head>
            <body>
                <iframe src="${doc.data}"></iframe>
            </body>
            </html>
        `);
    } else {
        newWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>${doc.name}</title>
                <style>
                    body { 
                        margin: 0; 
                        background: #1a1a1a; 
                        min-height: 100vh;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-family: 'Segoe UI', sans-serif;
                    }
                    .icon { font-size: 64px; margin-bottom: 20px; }
                    .name { font-size: 24px; margin-bottom: 10px; }
                    .meta { color: #999; margin-bottom: 30px; }
                    .btn-download {
                        background: linear-gradient(135deg, #24638c 0%, #32dad7 100%);
                        color: white;
                        border: none;
                        padding: 15px 30px;
                        border-radius: 10px;
                        font-size: 16px;
                        cursor: pointer;
                        text-decoration: none;
                    }
                </style>
            </head>
            <body>
                <div class="icon">📄</div>
                <div class="name">${doc.name}</div>
                <div class="meta">${doc.filename} • ${(doc.size / 1024).toFixed(1)} Ko</div>
                <a href="${doc.data}" download="${doc.filename}" class="btn-download">
                    📥 Télécharger le fichier
                </a>
            </body>
            </html>
        `);
    }
}

function downloadDocument(docId, source) {
    const docs = source === 'admin' ? currentDocuments.admin : currentDocuments.employee;
    const doc = docs.find(d => d.id === docId);
    
    if (!doc) return;
    
    const link = document.createElement('a');
    link.href = doc.data;
    link.download = doc.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function deleteDocument(docId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;
    
    currentDocuments.admin = currentDocuments.admin.filter(d => d.id !== docId);
    localStorage.setItem(`documents_admin_${employeeId}`, JSON.stringify(currentDocuments.admin));
    
    showNotification('Document supprimé', 'success');
    displayDocuments();
}
function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            // Retirer active de tous les tabs
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            // Activer le tab cliqué
            btn.classList.add('active');
            const tabContent = document.getElementById(`tab-${tabId}`);
            if (tabContent) tabContent.classList.add('active');
            
            // Rafraîchir le contenu selon le tab
            if (tabId === 'leaves') updateLeavesCalendar();
            else if (tabId === 'payrolls') updatePayrollsList();
            else if (tabId === 'cra') updateCRAList();
            else if (tabId === 'documents') loadDocuments();
            else if (tabId === 'messages') displayMessages();
        });
    });
}

// ==========================================
// UTILITAIRES
// ==========================================
function formatDate(dateString) {
    if (!dateString) return "Non renseigné";
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    } catch (e) {
        return dateString;
    }
}

function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            // Retirer active de tous les tabs
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            // Activer le tab cliqué
            btn.classList.add('active');
            const tabContent = document.getElementById(`tab-${tabId}`);
            if (tabContent) tabContent.classList.add('active');
            
            // Rafraîchir le contenu selon le tab
            if (tabId === 'leaves') updateLeavesCalendar();
            else if (tabId === 'payrolls') updatePayrollsList();
            else if (tabId === 'cra') updateCRAList();
            else if (tabId === 'messages') displayMessages();
        });
    });
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function backToList() { 
    window.location.href = "adminRH.html"; 
}

function logout() { 
    localStorage.removeItem("user"); 
    window.location.href = "login.html"; 
}

// ==========================================
// ÉCOUTE MISES À JOUR TEMPS RÉEL
// ==========================================
window.addEventListener('storage', function(e) {
    if (e.key === 'all_cras' || e.key === 'all_leaves' || e.key === `leaves_employee_${employeeId}`) {
        loadAllData().then(() => {
            const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
            if (activeTab === 'leaves') updateLeavesCalendar();
            else if (activeTab === 'cra') updateCRAList();
        });
    }
function showNotification(message, type = 'info') {
    // Supprimer les notifications existantes
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle';
    const color = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
    
    notification.innerHTML = `
        <i class="fas fa-${icon}" style="color: ${color}; font-size: 20px;"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Animation d'entrée
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Disparition automatique
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}});