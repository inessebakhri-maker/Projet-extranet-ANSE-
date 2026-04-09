// ==========================================
// CRA FORM - VERSION COULEURS UNIQUEMENT AU CLIC
// ==========================================

const { jsPDF } = window.jspdf;
let currentCRAData = null;
let calendarState = {};

const joursFeries = {
    2026: { 0: [1], 3: [5, 13], 4: [1, 8], 5: [21], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2027: { 0: [1], 3: [28], 4: [1, 6, 8], 5: [7], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2028: { 0: [1], 3: [17], 4: [1, 8], 5: [29], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2029: { 0: [1], 3: [9], 4: [1, 8], 5: [21], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2030: { 0: [1], 3: [22], 4: [1, 8], 5: [13], 6: [14], 7: [15], 10: [1, 11], 11: [25] }
};

const moisNoms = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 CRA Form chargé - Version couleurs au clic uniquement');
    
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) document.getElementById('concepteur').value = user.name;
    
    generateEmptyCalendar();
    
    document.getElementById('craForm').addEventListener('submit', function(e) {
        e.preventDefault();
        previewPDF();
    });
});

function generateEmptyCalendar() {
    document.getElementById('calendarGrid').innerHTML = '<div class="calendar-message">Veuillez sélectionner un mois et une année</div>';
    document.getElementById('calendarTitle').textContent = 'Sélectionnez un mois';
}

function updateCalendar() {
    const mois = parseInt(document.getElementById('mois').value);
    const annee = parseInt(document.getElementById('annee').value);
    
    if (isNaN(mois) || isNaN(annee)) {
        generateEmptyCalendar();
        return;
    }
    
    document.getElementById('calendarTitle').textContent = `${moisNoms[mois]} ${annee}`;
    generateCalendarGrid(mois, annee);
}

function generateCalendarGrid(mois, annee) {
    console.log(`📅 Génération du calendrier : ${moisNoms[mois]} ${annee}`);
    
    calendarState = { presence: [], maladie: [], conges: [], weekend: [], feries: [] };
    
    const dernierJour = new Date(annee, mois + 1, 0).getDate();
    
    for (let jour = 1; jour <= dernierJour; jour++) {
        const date = new Date(annee, mois, jour);
        const jourSemaine = date.getDay();
        
        if (jourSemaine === 0 || jourSemaine === 6) calendarState.weekend.push(jour);
        if (joursFeries[annee]?.[mois]?.includes(jour)) calendarState.feries.push(jour);
    }
    
    let html = '<div class="calendar-header">Jours</div>';
    
    for (let i = 1; i <= dernierJour; i++) {
        const date = new Date(annee, mois, i);
        const estWeekend = date.getDay() === 0 || date.getDay() === 6;
        const estFerie = calendarState.feries.includes(i);
        const classSpecial = estFerie ? 'day-header ferie' : (estWeekend ? 'day-header weekend' : 'day-header');
        html += `<div class="${classSpecial}">${i}</div>`;
    }
    
    const types = [
        { key: 'presence', label: 'Présence', symbol: 'X' },
        { key: 'maladie', label: 'Maladie', symbol: 'M' },
        { key: 'conges', label: 'Congés', symbol: 'C' },
        { key: 'weekend', label: 'Week-ends/Fériés', symbol: '' }
    ];
    
    types.forEach(type => {
        html += `<div class="row-label">${type.label}</div>`;
        
        for (let jour = 1; jour <= dernierJour; jour++) {
            const date = new Date(annee, mois, jour);
            const estWeekend = date.getDay() === 0 || date.getDay() === 6;
            const estFerie = calendarState.feries.includes(jour);
            
            let cellClass = 'day-cell';
            let content = '';
            let title = '';
            
            // Les cases ne sont colorées qu'au clic (classe active)
            if (type.key === 'weekend') {
                if (estFerie) {
                    content = 'F';
                    title = 'Férié - Cliquez pour cocher';
                } else if (estWeekend) {
                    title = 'Weekend - Cliquez pour cocher';
                } else {
                    title = 'Jour normal';
                }
            } else {
                if (estFerie) {
                    title = 'Férié - Cliquez pour cocher';
                } else if (estWeekend) {
                    title = 'Weekend - Cliquez pour cocher';
                } else {
                    title = 'Cliquez pour cocher';
                }
                content = type.symbol;
            }
            
            cellClass += ` ${type.key}`;
            
            // Stocker l'info si c'est un weekend ou férié pour usage interne (pas pour le style)
            if (estFerie) cellClass += ' is-ferie';
            if (estWeekend) cellClass += ' is-weekend';
            
            // PAS DE CLASSE ferie OU weekend DANS cellClass - uniquement au clic via toggleDay
            
            html += `<div class="${cellClass}" data-day="${jour}" data-type="${type.key}" data-clickable="true" title="${title}" style="cursor:pointer !important; pointer-events:auto !important;">${content}</div>`;
        }
    });
    
    document.getElementById('calendarGrid').innerHTML = html;
    
    // FORCER LES ÉVÉNEMENTS EN JAVASCRIPT
    setTimeout(() => {
        forceClickableCalendar();
        calculateTotal();
    }, 100);
}

// FONCTION QUI FORCE TOUS LES CLICS
function forceClickableCalendar() {
    const cells = document.querySelectorAll('.day-cell[data-clickable="true"]');
    let countWeekend = 0;
    let countTotal = 0;
    
    cells.forEach(cell => {
        // Forcer le style
        cell.style.cursor = 'pointer';
        cell.style.pointerEvents = 'auto';
        
        // Supprimer les anciens événements
        const newCell = cell.cloneNode(true);
        cell.parentNode.replaceChild(newCell, cell);
        
        // Ajouter l'événement
        newCell.addEventListener('click', function(e) {
            e.stopPropagation();
            e.preventDefault();
            
            const day = parseInt(this.getAttribute('data-day'));
            const type = this.getAttribute('data-type');
            
            console.log(`🖱️ Clic détecté : Jour ${day}, Type ${type}`);
            toggleDay(this, type, day);
        });
        
        countTotal++;
        if (newCell.classList.contains('is-weekend')) countWeekend++;
    });
    
    console.log(`✅ ${countTotal} cases rendues cliquables (dont ${countWeekend} weekends)`);
}

function toggleDay(cell, type, day) {
    console.log(`🔄 Toggle : Jour ${day}, Type ${type}`);
    
    const symbols = { presence: 'X', maladie: 'M', conges: 'C', weekend: 'F' };
    const isChecked = cell.classList.contains('active');
    const isFerie = cell.classList.contains('is-ferie');
    const isWeekend = cell.classList.contains('is-weekend');
    
    if (isChecked) {
        // Décocher - retirer toutes les classes de couleur
        cell.classList.remove('active', 'presence', 'maladie', 'conges', 'weekend', 'ferie');
        
        // Remettre le contenu par défaut
        if (type === 'weekend') {
            cell.textContent = isFerie ? 'F' : '';
        } else {
            cell.textContent = symbols[type];
        }
        
        const index = calendarState[type].indexOf(day);
        if (index > -1) calendarState[type].splice(index, 1);
        console.log(`➖ Jour ${day} décoché de ${type}`);
    } else {
        // Décocher d'abord les autres types pour ce jour
        ['presence', 'maladie', 'conges', 'weekend'].forEach(otherType => {
            const otherIndex = calendarState[otherType].indexOf(day);
            if (otherIndex > -1) {
                calendarState[otherType].splice(otherIndex, 1);
                const otherCell = document.querySelector(`.day-cell[data-day="${day}"][data-type="${otherType}"]`);
                if (otherCell) {
                    otherCell.classList.remove('active', 'presence', 'maladie', 'conges', 'weekend', 'ferie');
                    const otherFerie = otherCell.classList.contains('is-ferie');
                    otherCell.textContent = otherType === 'weekend' ? (otherFerie ? 'F' : '') : symbols[otherType];
                }
            }
        });
        
        // Cocher - ajouter la classe active et la classe de couleur spécifique
        cell.classList.add('active');
        
        // Ajouter la classe de couleur selon le type - C'EST ICI QUE LA COULEUR S'APPLIQUE
        if (type === 'presence') cell.classList.add('presence');
        else if (type === 'maladie') cell.classList.add('maladie');
        else if (type === 'conges') cell.classList.add('conges');
        else if (type === 'weekend') {
            if (isFerie) cell.classList.add('ferie');
            else cell.classList.add('weekend');
        }
        
        cell.textContent = symbols[type];
        calendarState[type].push(day);
        console.log(`➕ Jour ${day} coché dans ${type}`);
    }
    
    calculateTotal();
}

function calculateTotal() {
    const total = calendarState.presence.length + calendarState.weekend.length;
    document.getElementById('totalJours').value = total;
    console.log(`📊 Total jours travaillés : ${total}`);
}

function collectFormData() {
    const moisIndex = parseInt(document.getElementById('mois').value);
    return {
        concepteur: document.getElementById('concepteur').value,
        mois: moisNoms[moisIndex],
        moisIndex: moisIndex,
        annee: parseInt(document.getElementById('annee').value),
        societe: document.getElementById('societe').value,
        projet: document.getElementById('projet').value,
        adresse: document.getElementById('adresse').value,
        chefProjet: document.getElementById('chefProjet').value,
        totalJours: document.getElementById('totalJours').value,
        missions: document.getElementById('missions').value,
        problemes: document.getElementById('problemes').value,
        planning: document.getElementById('planning').value,
        dateAnse: document.getElementById('dateAnse').value,
        visaAnse: document.getElementById('visaAnse').value,
        dateClient: document.getElementById('dateClient').value,
        visaClient: document.getElementById('visaClient').value,
        calendar: { ...calendarState }
    };
}

function generatePDFHTML(data) {
    const mois = data.moisIndex;
    const annee = data.annee;
    const dernierJour = new Date(annee, mois + 1, 0).getDate();
    
    let calendarRows = '';
    const types = [
        { key: 'presence', label: 'Présence', symbol: 'X', color: '#c8e6c9' },
        { key: 'maladie', label: 'Maladie', symbol: 'M', color: '#ffcc80' },
        { key: 'conges', label: 'Congés', symbol: 'C', color: '#90caf9' },
        { key: 'weekend', label: 'Week-ends/Fériés', symbol: '', color: '#f0f0f0' }
    ];
    
    types.forEach(type => {
        calendarRows += `<tr><td style="border:1px solid #000;padding:5px;font-weight:bold;font-size:10px;background:#f5f5f5">${type.label}</td>`;
        
        for (let jour = 1; jour <= dernierJour; jour++) {
            const date = new Date(annee, mois, jour);
            const estWeekend = date.getDay() === 0 || date.getDay() === 6;
            const estFerie = data.calendar.feries?.includes(jour);
            const hasMark = data.calendar[type.key]?.includes(jour);
            
            let bgColor = '#fff';
            let symbol = '';
            
            if (type.key === 'weekend') {
                if (hasMark) {
                    bgColor = '#ffeb3b';
                    symbol = 'F';
                } else if (estFerie) {
                    bgColor = '#fff9c4';
                    symbol = 'F';
                } else if (estWeekend) {
                    bgColor = '#f0f0f0';
                }
            } else if (hasMark) {
                bgColor = type.color;
                symbol = type.symbol;
            }
            
            calendarRows += `<td style="border:1px solid #000;text-align:center;background:${bgColor};font-size:10px;width:25px;height:25px">${symbol}</td>`;
        }
        calendarRows += '</tr>';
    });
    
    let dayHeaders = '';
    for (let i = 1; i <= dernierJour; i++) {
        const date = new Date(annee, mois, i);
        const estWeekend = date.getDay() === 0 || date.getDay() === 6;
        const estFerie = data.calendar.feries?.includes(i);
        const bgColor = estFerie ? '#ffeb3b' : (estWeekend ? '#e0e0e0' : '#e0e0e0');
        dayHeaders += `<td style="border:1px solid #000;padding:5px;text-align:center;font-size:10px;width:25px;background:${bgColor}">${i}</td>`;
    }
    
    return `
    <div style="font-family:Arial,sans-serif;padding:20px;max-width:800px;margin:0 auto">
        <div style="display:flex;justify-content:space-between;margin-bottom:20px">
            <div>
                <div style="color:#24638c;font-size:24px;font-weight:bold">anse TECHNOLOGY</div>
                <div style="font-size:11px;font-style:italic">Solutions for Digital TV</div>
            </div>
            <div style="text-align:right;font-size:12px">
                <div>1 place Jules Mazarin</div>
                <div>83000 TOULON</div>
            </div>
        </div>
        <h1 style="text-align:center;font-size:20px;margin:20px 0;text-transform:uppercase">Rapport d'activité mensuel</h1>
        <p style="text-align:center;font-size:11px;font-style:italic;margin-bottom:20px">A faxer le dernier jour du mois dûment complété / Envoyer un rapport prévisionnel le 24 du mois.</p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
            <tr>
                <td style="border:1px solid #000;padding:8px;width:50%"><strong>Concepteur :</strong> ${data.concepteur}</td>
                <td style="border:1px solid #000;padding:8px"><strong>Mois :</strong> ${data.mois} ${data.annee}</td>
            </tr>
            <tr>
                <td style="border:1px solid #000;padding:8px"><strong>Société (client) :</strong> ${data.societe || ''}<br><strong>Adresse :</strong> ${data.adresse || ''}</td>
                <td style="border:1px solid #000;padding:8px"><strong>Nom du projet :</strong> ${data.projet || ''}<br><strong>Chef de projet :</strong> ${data.chefProjet || ''}</td>
            </tr>
        </table>
        <div style="margin-bottom:20px">
            <table style="width:100%;border-collapse:collapse">
                <tr style="background:#24638c;color:white">
                    <td style="border:1px solid #000;padding:5px;font-size:10px">Jours</td>
                    ${dayHeaders}
                </tr>
                ${calendarRows}
            </table>
            <div style="display:flex;gap:20px;justify-content:center;margin:15px 0;font-size:11px;flex-wrap:wrap">
                <div><span style="border:1px solid #000;padding:2px 8px;background:#c8e6c9;margin-right:5px">X</span>Présence</div>
                <div><span style="border:1px solid #000;padding:2px 8px;background:#ffcc80;margin-right:5px">M</span>Maladie</div>
                <div><span style="border:1px solid #000;padding:2px 8px;background:#90caf9;margin-right:5px">C</span>Congés</div>
                <div><span style="border:1px solid #000;padding:2px 8px;background:#f0f0f0;margin-right:5px"></span>Week-end</div>
                <div><span style="border:1px solid #000;padding:2px 8px;background:#ffeb3b;margin-right:5px">F</span>Férié</div>
            </div>
            <div style="text-align:right;padding:10px;border:2px solid #24638c;display:inline-block;float:right">
                <strong>Total : ${data.totalJours} jours travaillés</strong>
            </div>
            <div style="clear:both"></div>
        </div>
        <div style="border:1px solid #000;margin-bottom:15px">
            <div style="background:#f5f5f5;padding:8px;border-bottom:1px solid #000;font-weight:bold">Missions réalisées :</div>
            <div style="padding:15px;min-height:80px;white-space:pre-wrap">${data.missions || '-'}</div>
        </div>
        <div style="border:1px solid #000;margin-bottom:15px">
            <div style="background:#f5f5f5;padding:8px;border-bottom:1px solid #000;font-weight:bold">Problèmes rencontrés :</div>
            <div style="padding:15px;min-height:60px;white-space:pre-wrap">${data.problemes || '-'}</div>
        </div>
        <div style="border:1px solid #000;margin-bottom:15px">
            <div style="background:#f5f5f5;padding:8px;border-bottom:1px solid #000;font-weight:bold">Planning du mois suivant :</div>
            <div style="padding:15px;min-height:60px;white-space:pre-wrap">${data.planning || '-'}</div>
        </div>
        <table style="width:100%;border-collapse:collapse">
            <tr>
                <td style="border:1px solid #000;padding:15px;width:50%;vertical-align:top">
                    <strong>Date et Visa ANSE TECHNOLOGY :</strong><br><br>
                    Date: ${data.dateAnse || '_________________'}<br><br>
                    Signature: ${data.visaAnse || '_________________'}
                </td>
                <td style="border:1px solid #000;padding:15px;vertical-align:top">
                    <strong>Date et Visa Client :</strong><br><br>
                    Date: ${data.dateClient || '_________________'}<br><br>
                    Signature: ${data.visaClient || '_________________'}
                </td>
            </tr>
        </table>
    </div>`;
}

function previewPDF() {
    if (!document.getElementById('mois').value) {
        alert('Veuillez sélectionner un mois');
        return;
    }
    currentCRAData = collectFormData();
    document.getElementById('previewContainer').innerHTML = generatePDFHTML(currentCRAData);
    document.getElementById('previewModal').classList.add('show');
}

function closePreview() {
    document.getElementById('previewModal').classList.remove('show');
}

async function downloadPDF() {
    if (!currentCRAData) currentCRAData = collectFormData();
    
    const element = document.getElementById('previewContainer').firstElementChild;
    const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false });
    const imgData = canvas.toDataURL('image/png');
    
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
    
    pdf.addImage(imgData, 'PNG', (pdfWidth - imgWidth * ratio) / 2, 10, imgWidth * ratio, imgHeight * ratio);
    
    const user = JSON.parse(localStorage.getItem("user"));
    const craInfo = {
        id: Date.now(),
        employeeId: user?.id,
        employeeName: user?.name,
        mois: currentCRAData.mois,
        annee: currentCRAData.annee,
        dateCreation: new Date().toISOString(),
        totalJours: currentCRAData.totalJours,
        pdfData: pdf.output('datauristring'),
        calendar: currentCRAData.calendar
    };
    
    const craList = JSON.parse(localStorage.getItem(`cra_employee_${user?.id}`) || '[]');
    craList.push(craInfo);
    localStorage.setItem(`cra_employee_${user?.id}`, JSON.stringify(craList));
    
    const allCRAs = JSON.parse(localStorage.getItem('all_cras') || '[]');
    allCRAs.push(craInfo);
    localStorage.setItem('all_cras', JSON.stringify(allCRAs));
    
    pdf.save(`CRA_${currentCRAData.concepteur}_${currentCRAData.mois}_${currentCRAData.annee}.pdf`);
    alert('✅ CRA enregistré et téléchargé !');
    closePreview();
}

console.log('✅ CRA Form Version couleurs au clic chargée');