// ==========================================
// EMPLOYEE.JS - Espace Employé Complet
// ==========================================

// Vérification de l'authentification
const user = JSON.parse(localStorage.getItem("user"));
if (!user || user.role !== "employee") {
    window.location.href = "login.html";
}

// Variables globales
let employeeData = null;
let craCalendarData = {
    presence: [],
    maladie: [],
    conges: [],
    weekend: [],
    feries: []
};

// Jours fériés français (2026-2030)
const joursFeries = {
    2026: { 0: [1], 3: [5, 13], 4: [1, 8], 5: [1], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2027: { 0: [1], 3: [28], 4: [1, 6, 8], 5: [7], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2028: { 0: [1], 3: [17], 4: [1, 8], 5: [29], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2029: { 0: [1], 3: [9], 4: [1, 8], 5: [21], 6: [14], 7: [15], 10: [1, 11], 11: [25] },
    2030: { 0: [1], 3: [22], 4: [1, 8], 5: [13], 6: [14], 7: [15], 10: [1, 11], 11: [25] }
};

const moisNoms = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
                  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

// ==========================================
// INITIALISATION
// ==========================================
document.addEventListener('DOMContentLoaded', function () {
    console.log('🚀 Employee.js chargé');

    loadEmployeeData();
    setupNavigation();
    initLeaveForm();
    initCRAForm();
    loadEmployeeCRAs();
    loadEmployeeLeaves();
    loadNotifications();
    initEmployeeMessaging();

    // Charger les données utilisateur si pas déjà fait
    if (!localStorage.getItem("users_data")) {
        fetch("./log.json")
            .then(res => res.json())
            .then(data => {
                localStorage.setItem("users_data", JSON.stringify(data.users));
            });
    }
});

// ==========================================
// TOAST NOTIFICATIONS (style admin)
// ==========================================
function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        Object.assign(container.style, {
            position: 'fixed',
            bottom: '30px',
            right: '30px',
            zIndex: '9999',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            pointerEvents: 'none'
        });
        document.body.appendChild(container);
    }

    const gradients = {
        success: 'linear-gradient(135deg, #24638c 0%, #32dad7 100%)',
        error:   'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        warning: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        info:    'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
    };

    const toast = document.createElement('div');
    Object.assign(toast.style, {
        background: gradients[type] || gradients.success,
        color: 'white',
        padding: '14px 22px',
        borderRadius: '14px',
        fontFamily: "'Poppins', sans-serif",
        fontSize: '14px',
        fontWeight: '600',
        boxShadow: '0 10px 30px rgba(36,99,140,0.35)',
        transform: 'translateX(120px)',
        opacity: '0',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        pointerEvents: 'all',
        maxWidth: '350px'
    });
    toast.textContent = message;
    container.appendChild(toast);

    // Entrée
    requestAnimationFrame(() => requestAnimationFrame(() => {
        toast.style.transform = 'translateX(0)';
        toast.style.opacity = '1';
    }));

    // Sortie
    setTimeout(() => {
        toast.style.transform = 'translateX(120px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}

// ==========================================
// NAVIGATION CHIPS (remplace sidebar)
// ==========================================
function setupNavigation() {
    // Les chips appellent showSection() via onclick — rien à brancher ici.
    // On s'assure juste que le premier chip est actif au démarrage.
    const firstChip = document.querySelector('.chip');
    if (firstChip && !document.querySelector('.chip.active')) {
        firstChip.classList.add('active');
    }
}

function showSection(sectionName) {
    // Retirer l'état actif de toutes les sections
    document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));

    // Retirer l'état actif de tous les chips
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));

    // Activer le chip correspondant (cherche par data-section ou par onclick)
    const activeChip = document.querySelector(`.chip[data-section="${sectionName}"]`);
    if (activeChip) activeChip.classList.add('active');

    // Activer la section cible
    const targetSection = document.getElementById(sectionName + '-section');
    if (targetSection) targetSection.classList.add('active');
}

// ==========================================
// BADGES CHIPS
// ==========================================
function updateChipBadge(badgeId, count) {
    const badge = document.getElementById(badgeId);
    if (!badge) return;
    badge.textContent = count;
    count > 0 ? badge.classList.add('show') : badge.classList.remove('show');
}

// ==========================================
// NOTIFICATIONS & BADGES
// ==========================================
function loadNotifications() {
    // Badge congés
    const mesConges = JSON.parse(localStorage.getItem(`leaves_employee_${user.id}`) || '[]');
    const enAttente = mesConges.filter(c => c.status === 'En attente').length;
    updateChipBadge('badgeLeaves', enAttente);

    // Badge documents
    const myDocs = JSON.parse(localStorage.getItem(`documents_${user.id}`) || '[]');
    const newDocs = myDocs.filter(d => !d.read).length;
    updateChipBadge('documentBadge', newDocs);

    // Badge messages
    const conversations = JSON.parse(localStorage.getItem('conversations') || '[]');
    const conv = conversations.find(c =>
        c.participants.includes(user.id) && c.participants.includes(1)
    );
    const unread = conv ? conv.messages.filter(m => m.senderId !== user.id && !m.read).length : 0;
    updateChipBadge('messageBadge', unread);

    // Charger les documents reçus
    loadReceivedDocuments();
}

// ==========================================
// DOCUMENTS REÇUS
// ==========================================
function loadReceivedDocuments() {
    const container = document.getElementById('receivedDocumentsList');
    if (!container) return;

    const myDocs = JSON.parse(localStorage.getItem(`documents_${user.id}`) || '[]');

    if (myDocs.length === 0) {
        container.innerHTML = '<div class="empty-message">Aucun document reçu</div>';
        return;
    }

    const typeIcons = {
        contrat:     'fa-file-contract',
        avenant:     'fa-file-signature',
        attestation: 'fa-certificate',
        fiche_poste: 'fa-clipboard-list',
        reglement:   'fa-book',
        justificatif:'fa-paperclip',
        autre:       'fa-file'
    };

    container.innerHTML = myDocs.map(doc => {
        const icon = typeIcons[doc.type] || 'fa-file';
        const unreadClass = doc.read ? '' : 'unread';
        const date = new Date(doc.uploadedAt).toLocaleDateString('fr-FR', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
        return `
        <div class="document-item ${unreadClass}" onclick="openDocument(${doc.id})">
            <div class="doc-icon"><i class="fas ${icon}" style="color:var(--color-1);"></i></div>
            <div class="doc-info">
                <strong>${doc.name || doc.type}</strong>
                <span>${date}</span>
            </div>
            <button class="btn-download-small" onclick="event.stopPropagation(); downloadDocument(${doc.id})">
                <i class="fas fa-download"></i>
            </button>
        </div>`;
    }).join('');
}

function openDocument(docId) {
    const myDocs = JSON.parse(localStorage.getItem(`documents_${user.id}`) || '[]');
    const idx = myDocs.findIndex(d => d.id === docId);
    if (idx === -1) return;
    myDocs[idx].read = true;
    localStorage.setItem(`documents_${user.id}`, JSON.stringify(myDocs));
    loadNotifications();
    const doc = myDocs[idx];
    if (doc.dataUrl) {
        const win = window.open('', '_blank');
        win.document.write(`<html><head><title>${doc.name}</title>
        <style>body{margin:0;background:#333;}iframe{width:100%;height:100vh;border:none;}</style>
        </head><body><iframe src="${doc.dataUrl}"></iframe></body></html>`);
    } else {
        showToast('Fichier non disponible en prévisualisation', 'info');
    }
}

function downloadDocument(docId) {
    const myDocs = JSON.parse(localStorage.getItem(`documents_${user.id}`) || '[]');
    const doc = myDocs.find(d => d.id === docId);
    if (!doc || !doc.dataUrl) { showToast('Fichier non disponible', 'error'); return; }
    const a = document.createElement('a');
    a.href = doc.dataUrl;
    a.download = doc.name || `document_${docId}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

function handleJustificatifUpload(input) {
    const preview = document.getElementById('justificatifPreview');
    if (!preview || !input.files || !input.files.length) return;
    const file = input.files[0];
    preview.style.display = 'flex';
    preview.innerHTML = `
        <i class="fas fa-file-check" style="font-size:26px;color:#059669;"></i>
        <div>
            <strong style="color:#065f46;">${file.name}</strong><br>
            <span style="font-size:12px;color:#059669;">${(file.size / 1024).toFixed(1)} Ko</span>
        </div>`;
}

function submitJustificatif() {
    const input = document.getElementById('justificatifFile');
    const type  = document.getElementById('justificatifType').value;
    if (!input || !input.files || !input.files.length) {
        showToast('Veuillez sélectionner un fichier', 'warning');
        return;
    }
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = function (e) {
        const doc = {
            id: Date.now(),
            employeeId: user.id,
            employeeName: user.name,
            type,
            name: file.name,
            dataUrl: e.target.result,
            uploadedAt: new Date().toISOString(),
            direction: 'employee_to_admin'
        };
        const adminDocs = JSON.parse(localStorage.getItem('admin_justificatifs') || '[]');
        adminDocs.push(doc);
        localStorage.setItem('admin_justificatifs', JSON.stringify(adminDocs));
        showToast('Justificatif envoyé avec succès !', 'success');
        input.value = '';
        const preview = document.getElementById('justificatifPreview');
        if (preview) preview.style.display = 'none';
    };
    reader.readAsDataURL(file);
}

// ==========================================
// CHARGEMENT DES DONNÉES
// ==========================================
function loadEmployeeData() {
    fetch("./data.json")
        .then(res => res.json())
        .then(data => {
            employeeData = data.employees.find(emp => emp.name === user.name);

            if (!employeeData) {
                employeeData = {
                    id: user.id,
                    name: user.name,
                    poste: "Non défini",
                    email: user.email,
                    departement: "Non défini"
                };
            }

            displayEmployeeInfo(employeeData);
            loadLeaves(data.leaves);
            loadCRA(data.cra);
            loadPayrolls(data.payrolls);
            updateStats(data);
        })
        .catch(error => {
            console.error("Erreur:", error);
        });
}

// ==========================================
// AFFICHAGE DES INFORMATIONS
// ==========================================
function displayEmployeeInfo(employee) {
    // Header
    document.getElementById("employeeName").textContent = employee.name;
    document.getElementById("employeePoste").textContent = employee.poste;

    // Vue d'ensemble
    document.getElementById("profileName").textContent = employee.name;
    document.getElementById("profilePoste").textContent = employee.poste;
    document.getElementById("profileId").textContent = `#${employee.id}`;

    // Section Profil
    const initials = employee.name.split(' ').map(n => n[0]).join('').substring(0, 2);
    document.getElementById("avatarInitials").textContent = initials;
    document.getElementById("profileFullName").textContent = employee.name;
    document.getElementById("profilePosition").textContent = employee.poste;
    document.getElementById("profileEmployeeId").textContent = `#${employee.id}`;

    updateProfileDisplay(employee);
}

function updateProfileDisplay(employee) {
    const fields = {
        'profileDisplayName':    employee.name,
        'profileDisplayEmail':   employee.email,
        'profileDisplayPhone':   employee.telephone || employee.phone || 'Non renseigné',
        'profileDisplayAddress': employee.adresse || 'Non renseignée',
        'profileDisplayPoste':   employee.poste,
        'profileDisplayDept':    employee.departement || 'Non défini'
    };
    Object.keys(fields).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = fields[id];
    });
}

// ==========================================
// GESTION DU PROFIL MODIFIABLE
// ==========================================
function enableProfileEdit() {
    const users = JSON.parse(localStorage.getItem("users_data")) || [];
    const currentUser = users.find(u => u.id === user.id) || user;

    document.getElementById("editName").value    = currentUser.name || "";
    document.getElementById("editEmail").value   = currentUser.email || "";
    document.getElementById("editPhone").value   = currentUser.telephone || currentUser.phone || "";
    document.getElementById("editAddress").value = currentUser.adresse || "";
    document.getElementById("editPoste").value   = currentUser.poste || "";
    document.getElementById("editDept").value    = currentUser.departement || "";

    document.getElementById("editCurrentPassword").value = "";
    document.getElementById("editNewPassword").value     = "";
    document.getElementById("editConfirmPassword").value = "";

    document.getElementById("profileEditForm").style.display = "block";
    document.getElementById("profileDisplay").style.display  = "none";
    document.getElementById("editProfileBtn").style.display  = "none";
}

function cancelProfileEdit() {
    document.getElementById("profileEditForm").style.display = "none";
    document.getElementById("profileDisplay").style.display  = "block";
    document.getElementById("editProfileBtn").style.display  = "inline-flex";
}

function saveEmployeeProfile() {
    const name    = document.getElementById("editName").value.trim();
    const email   = document.getElementById("editEmail").value.trim();
    const phone   = document.getElementById("editPhone").value.trim();
    const address = document.getElementById("editAddress").value.trim();
    const poste   = document.getElementById("editPoste").value.trim();
    const dept    = document.getElementById("editDept").value.trim();

    const currentPassword = document.getElementById("editCurrentPassword").value;
    const newPassword     = document.getElementById("editNewPassword").value;
    const confirmPassword = document.getElementById("editConfirmPassword").value;

    if (!name || !email) {
        showToast("Le nom et l'email sont obligatoires", 'error');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showToast("Veuillez entrer un email valide", 'error');
        return;
    }

    const users = JSON.parse(localStorage.getItem("users_data")) || [];
    const emailExists = users.some(u => u.email === email && u.id !== user.id);
    if (emailExists) {
        showToast("Cet email est déjà utilisé par un autre compte", 'error');
        return;
    }

    let password = user.password;
    if (newPassword) {
        if (!currentPassword) { showToast("Veuillez entrer votre mot de passe actuel", 'error'); return; }
        if (currentPassword !== user.password) { showToast("Mot de passe actuel incorrect", 'error'); return; }
        if (newPassword !== confirmPassword) { showToast("Les nouveaux mots de passe ne correspondent pas", 'error'); return; }
        if (newPassword.length < 6) { showToast("Le mot de passe doit contenir au moins 6 caractères", 'error'); return; }
        password = newPassword;
    }

    const updatedUser = {
        ...user, name, email,
        telephone: phone, phone,
        adresse: address,
        poste: poste || user.poste,
        departement: dept,
        password
    };

    const userIndex = users.findIndex(u => u.id === user.id);
    if (userIndex !== -1) {
        users[userIndex] = updatedUser;
    } else {
        users.push(updatedUser);
    }

    localStorage.setItem("users_data", JSON.stringify(users));
    localStorage.setItem("user", JSON.stringify(updatedUser));

    employeeData = { ...employeeData, ...updatedUser };
    displayEmployeeInfo(updatedUser);

    showToast('Profil mis à jour avec succès !', 'success');
    cancelProfileEdit();
}

// ==========================================
// GESTION DES CONGÉS — FORMULAIRE
// ==========================================
function initLeaveForm() {
    const leaveEmployeeName = document.getElementById('leaveEmployeeName');
    const leaveEmployeeDate = document.getElementById('leaveEmployeeDate');

    if (leaveEmployeeName) leaveEmployeeName.value = user.name;
    if (leaveEmployeeDate) leaveEmployeeDate.value = new Date().toISOString().split('T')[0];

    initSignaturePad('employeeSignature');

    const submitBtn = document.querySelector('#leaveRequestForm .btn-primary[type="submit"]');
    if (submitBtn) {
        submitBtn.onclick = function (e) {
            e.preventDefault();
            e.stopPropagation();
            submitLeaveRequest();
            return false;
        };
    }

    const leaveForm = document.getElementById('leaveRequestForm');
    if (leaveForm) {
        leaveForm.addEventListener('submit', function (e) {
            e.preventDefault();
            submitLeaveRequest();
        });
    }
}

function initSignaturePad(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let isDrawing = false, lastX = 0, lastY = 0;

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    function getPos(e) {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.clientX || (e.touches && e.touches[0].clientX);
        const clientY = e.clientY || (e.touches && e.touches[0].clientY);
        return { x: clientX - rect.left, y: clientY - rect.top };
    }

    function start(e) { isDrawing = true; const p = getPos(e); lastX = p.x; lastY = p.y; e.preventDefault(); }
    function draw(e) {
        if (!isDrawing) return;
        e.preventDefault();
        const p = getPos(e);
        ctx.beginPath(); ctx.moveTo(lastX, lastY); ctx.lineTo(p.x, p.y); ctx.stroke();
        lastX = p.x; lastY = p.y;
    }
    function stop() { isDrawing = false; }

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stop);
    canvas.addEventListener('mouseout', stop);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', stop);
}

function clearSignature(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

function calculateLeaveDays() {
    const start = document.getElementById('leaveDateStart').value;
    const end   = document.getElementById('leaveDateEnd').value;
    if (!start || !end) return;

    let count = 0, cur = new Date(start), endDate = new Date(end);
    while (cur <= endDate) {
        const d = cur.getDay();
        if (d !== 0 && d !== 6) count++;
        cur.setDate(cur.getDate() + 1);
    }
    document.getElementById('leaveDays').value = count;
}

async function submitLeaveRequest() {
    console.log("=== SUBMIT LEAVE REQUEST ===");

    if (!window.jspdf || !window.jspdf.jsPDF) {
        showToast("La bibliothèque PDF n'est pas chargée. Rafraîchissez la page.", 'error');
        return;
    }

    const leaveData = {
        id: Date.now(),
        employeeId:   user.id,
        employeeName: document.getElementById('leaveEmployeeName').value,
        manager:      document.getElementById('leaveManager').value,
        service:      document.getElementById('leaveService').value,
        type:         document.querySelector('input[name="leaveType"]:checked')?.value,
        dateStart:    document.getElementById('leaveDateStart').value,
        dateEnd:      document.getElementById('leaveDateEnd').value,
        days:         parseInt(document.getElementById('leaveDays').value) || 0,
        reason:       document.getElementById('leaveReason').value,
        employeeDate: document.getElementById('leaveEmployeeDate').value,
        status:       'En attente',
        dateCreation: new Date().toISOString()
    };

    if (!leaveData.type)    { showToast('Veuillez sélectionner un type de congé', 'warning'); return; }
    if (!leaveData.dateStart || !leaveData.dateEnd) { showToast('Veuillez sélectionner les dates', 'warning'); return; }
    if (!leaveData.manager) { showToast('Veuillez indiquer le responsable', 'warning'); return; }

    const canvas = document.getElementById('employeeSignature');
    const pixelBuffer = new Uint32Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.buffer);
    if (!pixelBuffer.some(c => c !== 0)) { showToast('Veuillez signer le formulaire', 'warning'); return; }

    leaveData.employeeSignature = canvas.toDataURL();

    try {
        const pdfEmployee = await generateLeavePDF(leaveData, false);
        leaveData.pdfEmployee = pdfEmployee;

        // Sauvegarder employé
        const mesConges = JSON.parse(localStorage.getItem(`leaves_employee_${user.id}`) || '[]');
        mesConges.push(leaveData);
        localStorage.setItem(`leaves_employee_${user.id}`, JSON.stringify(mesConges));

        // Sauvegarder admin
        const pendingLeaves = JSON.parse(localStorage.getItem('pending_leaves') || '[]');
        pendingLeaves.push(leaveData);
        localStorage.setItem('pending_leaves', JSON.stringify(pendingLeaves));

        // Notification admin
        const notifications = JSON.parse(localStorage.getItem('admin_notifications') || '[]');
        notifications.push({
            id: Date.now(), type: 'leave_request',
            message: `${user.name} a soumis une demande de ${leaveData.type}`,
            employeeId: user.id, leaveId: leaveData.id,
            date: new Date().toISOString(), lu: false
        });
        localStorage.setItem('admin_notifications', JSON.stringify(notifications));

        window.dispatchEvent(new StorageEvent('storage', {
            key: 'pending_leaves', newValue: JSON.stringify(pendingLeaves)
        }));

        showToast('Demande de congé soumise avec succès !', 'success');

        document.getElementById('leaveRequestForm').reset();
        clearSignature('employeeSignature');
        document.getElementById('leaveEmployeeName').value = user.name;
        document.getElementById('leaveEmployeeDate').value = new Date().toISOString().split('T')[0];

        showSection('leaves');
        loadEmployeeLeaves();
        loadNotifications();

    } catch (error) {
        console.error("Erreur lors de la soumission:", error);
        showToast('Erreur lors de la soumission : ' + error.message, 'error');
    }
}

async function generateLeavePDF(data, isFinal = false) {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();

    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Formulaire de demande de congé', pageWidth / 2, 20, { align: 'center' });

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');

    let y = 35;

    pdf.setFont('helvetica', 'bold');   pdf.text('Nom de l\'employé :', 10, y);
    pdf.setFont('helvetica', 'normal'); pdf.text(data.employeeName, 60, y);

    y += 10;
    pdf.setFont('helvetica', 'bold');   pdf.text('Référent(e)/responsable :', 10, y);
    pdf.setFont('helvetica', 'normal'); pdf.text(data.manager || '', 70, y);

    y += 10;
    pdf.setFont('helvetica', 'bold');   pdf.text('Service :', 10, y);
    pdf.setFont('helvetica', 'normal'); pdf.text(data.service || '', 40, y);

    y += 15;
    pdf.setFont('helvetica', 'bold');
    pdf.text('Type de congé (à cocher) :', 10, y);

    y += 8;
    const types = [
        ['Congé payé', 'Congé sans solde'],
        ['RTT', 'Congé pour évènement familial'],
        ['Congé parental', 'Autre']
    ];
    types.forEach((row, idx) => {
        const yPos = y + idx * 8;
        row.forEach((type, colIdx) => {
            const xPos = 10 + colIdx * 95;
            pdf.text(`${data.type === type ? '[X]' : '[ ]'} ${type}`, xPos, yPos);
        });
    });

    y += 35;
    pdf.setFont('helvetica', 'bold');   pdf.text('Date :', 10, y);
    pdf.setFont('helvetica', 'normal'); pdf.text(`${data.dateStart} au ${data.dateEnd}`, 30, y);

    y += 10;
    pdf.setFont('helvetica', 'bold');   pdf.text('Nombre de jours :', 10, y);
    pdf.setFont('helvetica', 'normal'); pdf.text(data.days.toString(), 55, y);

    y += 15;
    pdf.setFont('helvetica', 'bold'); pdf.text('Motif :', 10, y);
    y += 5;
    pdf.rect(10, y, 190, 25);
    pdf.setFont('helvetica', 'normal');
    pdf.text(pdf.splitTextToSize(data.reason || '-', 185), 12, y + 7);

    y += 35;
    pdf.setFontSize(9); pdf.setFont('helvetica', 'italic');
    pdf.text('Vous devez soumettre vos demandes de congé (à l\'exception des congés maladie)', 10, y);
    pdf.text('deux jours avant leur date effective.', 10, y + 5);
    pdf.setFontSize(10); pdf.setFont('helvetica', 'normal');

    y += 20;
    pdf.setFont('helvetica', 'bold'); pdf.text('Signature de l\'employé', 10, y);
    y += 5;
    pdf.rect(10, y, 90, 30);
    if (data.employeeSignature) {
        try { pdf.addImage(data.employeeSignature, 'PNG', 12, y + 2, 86, 26); }
        catch (e) { console.warn("Erreur signature:", e); }
    }
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Date : ${data.employeeDate}`, 10, y + 40);

    y += 50;
    pdf.setFont('helvetica', 'bold'); pdf.text('Décision du responsable', 110, y - 45);
    pdf.rect(110, y - 40, 90, 50);

    if (isFinal && data.decision) {
        pdf.setFont('helvetica', 'normal');
        pdf.text(`${data.decision === 'Accordé' ? '[X]' : '[ ]'} Accordé`, 115, y - 30);
        pdf.text(`${data.decision === 'Refusé'  ? '[X]' : '[ ]'} Refusé`,  150, y - 30);
        y -= 15;
        pdf.text('Commentaires :', 112, y); y += 5;
        pdf.text(pdf.splitTextToSize(data.managerComment || '-', 85), 112, y);
        y += 25;
        pdf.text('Signature du responsable :', 112, y);
        if (data.managerSignature) {
            try { pdf.addImage(data.managerSignature, 'PNG', 112, y + 5, 86, 20); }
            catch (e) { console.warn("Erreur signature manager:", e); }
        }
        pdf.text(`Date : ${data.managerDate || ''}`, 112, y + 35);
    } else {
        pdf.setFont('helvetica', 'normal');
        pdf.text('[ ] Accordé', 115, y - 30);
        pdf.text('[ ] Refusé',  150, y - 30);
        pdf.text('Commentaires :', 112, y - 15);
        pdf.text('Signature du responsable :', 112, y + 10);
        pdf.text('Date :', 112, y + 35);
    }

    return pdf.output('datauristring');
}

async function previewLeavePDF() {
    const leaveData = {
        employeeName:      document.getElementById('leaveEmployeeName').value,
        manager:           document.getElementById('leaveManager').value,
        service:           document.getElementById('leaveService').value,
        type:              document.querySelector('input[name="leaveType"]:checked')?.value,
        dateStart:         document.getElementById('leaveDateStart').value,
        dateEnd:           document.getElementById('leaveDateEnd').value,
        days:              document.getElementById('leaveDays').value,
        reason:            document.getElementById('leaveReason').value,
        employeeDate:      document.getElementById('leaveEmployeeDate').value,
        employeeSignature: document.getElementById('employeeSignature').toDataURL()
    };

    if (!leaveData.type) { showToast('Veuillez sélectionner un type de congé', 'warning'); return; }

    const pdfData = await generateLeavePDF(leaveData, false);
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><title>Aperçu - Demande de congé</title>
    <style>body{margin:0;background:#333;}iframe{width:100%;height:100vh;border:none;}</style>
    </head><body><iframe src="${pdfData}"></iframe></body></html>`);
}

function loadEmployeeLeaves() {
    const container = document.getElementById('myLeavesList');
    if (!container) return;

    const mesConges = JSON.parse(localStorage.getItem(`leaves_employee_${user.id}`) || '[]');

    if (mesConges.length === 0) {
        container.innerHTML = '<div class="empty-message">Aucune demande de congé</div>';
        return;
    }

    mesConges.sort((a, b) => new Date(b.dateCreation) - new Date(a.dateCreation));

    container.innerHTML = mesConges.map(leave => {
        const statusClass = leave.status.toLowerCase().replace(' ', '-');
        return `
        <div class="leave-item ${statusClass}">
            <div class="leave-header">
                <span class="leave-type">${leave.type}</span>
                <span class="leave-status ${statusClass}">${leave.status}</span>
            </div>
            <div class="leave-dates">
                <i class="fas fa-calendar-alt" style="color:var(--color-2);"></i>
                ${formatDate(leave.dateStart)} au ${formatDate(leave.dateEnd)} (${leave.days} jours)
            </div>
            <div class="leave-manager">
                <i class="fas fa-user-tie" style="color:#aaa;"></i>
                Responsable : ${leave.manager} | Service : ${leave.service}
            </div>
            ${leave.decision ? `
            <div style="margin-top:10px; padding:10px; background:${leave.decision === 'Accordé' ? '#d1fae5' : '#fee2e2'}; border-radius:8px;">
                <strong>Décision :</strong> ${leave.decision}
                ${leave.managerComment ? `<br><em>${leave.managerComment}</em>` : ''}
            </div>` : ''}
            <div class="leave-actions">
                <button onclick="viewLeavePDF(${leave.id})" class="btn-primary" style="padding:8px 16px; font-size:13px;">
                    <i class="fas fa-eye"></i> Voir ma demande
                </button>
                ${leave.pdfFinal ? `
                <button onclick="downloadFinalLeavePDF(${leave.id})" class="btn-primary" style="padding:8px 16px; font-size:13px; background:linear-gradient(135deg,#10b981,#059669);">
                    <i class="fas fa-download"></i> Télécharger réponse
                </button>` : ''}
            </div>
        </div>`;
    }).join('');
}

function viewLeavePDF(leaveId) {
    const mesConges = JSON.parse(localStorage.getItem(`leaves_employee_${user.id}`) || '[]');
    const leave = mesConges.find(l => l.id === leaveId);
    if (!leave) return;
    const pdfData = leave.pdfFinal || leave.pdfEmployee;
    const win = window.open('', '_blank');
    win.document.write(`<html><head><title>Demande de congé</title>
    <style>body{margin:0;background:#333;}iframe{width:100%;height:100vh;border:none;}</style>
    </head><body><iframe src="${pdfData}"></iframe></body></html>`);
}

function downloadFinalLeavePDF(leaveId) {
    const mesConges = JSON.parse(localStorage.getItem(`leaves_employee_${user.id}`) || '[]');
    const leave = mesConges.find(l => l.id === leaveId);
    if (!leave || !leave.pdfFinal) return;
    const a = document.createElement('a');
    a.href = leave.pdfFinal;
    a.download = `Reponse_Conge_${leave.employeeName}_${leave.type}.pdf`;
    document.body.appendChild(a); a.click(); a.remove();
}

// ==========================================
// FORMULAIRE CRA
// ==========================================
function initCRAForm() {
    const moisSelect  = document.getElementById('craMois');
    const anneeSelect = document.getElementById('craAnnee');
    if (!moisSelect || !anneeSelect) return;

    const today = new Date();
    moisSelect.value  = today.getMonth().toString();
    anneeSelect.value = today.getFullYear().toString();

    const generateBtn = document.querySelector('#cra-form-section .btn-primary');
    if (generateBtn) {
        generateBtn.onclick = function (e) {
            e.preventDefault(); e.stopPropagation();
            genererCRAPDF(); return false;
        };
    }
    updateCRACalendar();
}

function updateCRACalendar() {
    const moisSelect    = document.getElementById('craMois');
    const anneeSelect   = document.getElementById('craAnnee');
    const calendarTitle = document.getElementById('craCalendarTitle');
    const calendarGrid  = document.getElementById('craCalendar');
    if (!moisSelect || !anneeSelect || !calendarGrid) return;

    const mois  = parseInt(moisSelect.value);
    const annee = parseInt(anneeSelect.value);

    if (isNaN(mois) || isNaN(annee)) {
        calendarGrid.innerHTML = '<div class="calendar-placeholder">Veuillez sélectionner un mois et une année</div>';
        return;
    }
    if (calendarTitle) calendarTitle.textContent = `${moisNoms[mois]} ${annee}`;

    craCalendarData = { presence: [], maladie: [], conges: [], weekend: [], feries: [] };

    const dernierJour = new Date(annee, mois + 1, 0).getDate();
    for (let j = 1; j <= dernierJour; j++) {
        const d = new Date(annee, mois, j).getDay();
        if (d === 0 || d === 6) craCalendarData.weekend.push(j);
        if (joursFeries[annee]?.[mois]?.includes(j)) craCalendarData.feries.push(j);
    }

    calendarGrid.style.gridTemplateColumns = `100px repeat(${dernierJour}, 1fr)`;

    let html = '<div class="calendar-header-cell">Jours</div>';
    for (let i = 1; i <= dernierJour; i++) {
        const d = new Date(annee, mois, i).getDay();
        const isWE = d === 0 || d === 6;
        const isFe = craCalendarData.feries.includes(i);
        let cls = 'calendar-day-header';
        if (isFe) cls += ' ferie'; else if (isWE) cls += ' weekend';
        html += `<div class="${cls}">${i}</div>`;
    }

    const types = [
        { key: 'presence', label: 'Présence', symbol: 'X' },
        { key: 'maladie',  label: 'Maladie',  symbol: 'M' },
        { key: 'conges',   label: 'Congés',   symbol: 'C' },
        { key: 'weekend',  label: 'WE/Fériés',symbol: ''  }
    ];

    types.forEach(type => {
        html += `<div class="calendar-row-label">${type.label}</div>`;
        for (let jour = 1; jour <= dernierJour; jour++) {
            const d = new Date(annee, mois, jour).getDay();
            const isWE = d === 0 || d === 6;
            const isFe = craCalendarData.feries.includes(jour);
            let cls = 'calendar-cell';
            let content = type.symbol;
            if (type.key === 'weekend') {
                if (isFe)      { cls += ' ferie';   content = 'F'; }
                else if (isWE) { cls += ' weekend';              }
            }
            cls += ` ${type.key}`;
            html += `<div class="${cls}" data-day="${jour}" data-type="${type.key}" onclick="toggleCRADay(this,'${type.key}',${jour})">${content}</div>`;
        }
    });

    calendarGrid.innerHTML = html;
    updateCRATotal();
}

function toggleCRADay(cell, type, day) {
    if (cell.classList.contains('disabled')) return;
    const symbols = { presence: 'X', maladie: 'M', conges: 'C' };
    const isChecked = cell.classList.contains('active');

    if (isChecked) {
        cell.classList.remove('active');
        cell.textContent = type === 'weekend' ? '' : symbols[type];
        const idx = craCalendarData[type].indexOf(day);
        if (idx > -1) craCalendarData[type].splice(idx, 1);
    } else {
        ['presence', 'maladie', 'conges'].forEach(ot => {
            const oi = craCalendarData[ot].indexOf(day);
            if (oi > -1) {
                craCalendarData[ot].splice(oi, 1);
                const oc = document.querySelector(`#craCalendar .calendar-cell[data-day="${day}"][data-type="${ot}"]`);
                if (oc) { oc.classList.remove('active'); oc.textContent = symbols[ot]; }
            }
        });
        cell.classList.add('active');
        cell.textContent = symbols[type];
        if (!craCalendarData[type].includes(day)) craCalendarData[type].push(day);
    }
    updateCRATotal();
}

function updateCRATotal() {
    const el = document.getElementById('craTotalJours');
    if (el) el.textContent = craCalendarData.presence.length;
}

async function genererCRAPDF() {
    const { jsPDF } = window.jspdf;

    const moisIndex = parseInt(document.getElementById('craMois').value);
    const annee     = parseInt(document.getElementById('craAnnee').value);
    if (isNaN(moisIndex) || isNaN(annee)) {
        showToast('Veuillez sélectionner un mois et une année', 'warning');
        return;
    }

    const data = {
        concepteur: user.name,
        mois:       moisNoms[moisIndex],
        moisIndex, annee,
        societe:    document.getElementById('craSociete').value,
        projet:     document.getElementById('craProjet').value,
        adresse:    document.getElementById('craAdresse').value,
        chefProjet: document.getElementById('craChefProjet').value,
        totalJours: craCalendarData.presence.length,
        missions:   document.getElementById('craMissions').value,
        problemes:  document.getElementById('craProblemes').value,
        planning:   document.getElementById('craPlanning').value,
        calendar:   { ...craCalendarData }
    };

    if (data.totalJours === 0) {
        if (!confirm('⚠️ Aucun jour de présence indiqué. Continuer quand même ?')) return;
    }

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();

    pdf.setFontSize(10);
    pdf.text('1 place Jules Mazarin', pageWidth - 50, 10);
    pdf.text('83000 TOULON', pageWidth - 50, 15);

    pdf.setFontSize(20); pdf.setFont('helvetica', 'bold');
    pdf.text('Rapport d\'activité mensuel', pageWidth / 2, 30, { align: 'center' });

    pdf.setFontSize(9); pdf.setFont('helvetica', 'italic');
    pdf.text('A faxer le dernier jour du mois dûment complété / Envoyer un rapport prévisionnel le 24 du mois.', pageWidth / 2, 38, { align: 'center' });

    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(11);
    let y = 50;

    pdf.rect(10, y, 95, 10); pdf.rect(105, y, 95, 10);
    pdf.text(`Concepteur : ${data.concepteur}`, 12, y + 7);
    pdf.text(`Mois : ${data.mois} ${data.annee}`, 107, y + 7);

    y += 10;
    pdf.rect(10, y, 95, 15); pdf.rect(105, y, 95, 15);
    pdf.text(`Société (client) : ${data.societe || ''}`, 12, y + 6);
    pdf.text(`Nom du projet : ${data.projet || ''}`, 107, y + 6);
    pdf.text(`Adresse : ${data.adresse || ''}`, 12, y + 12);
    pdf.text(`Chef de projet : ${data.chefProjet || ''}`, 107, y + 12);

    y += 25;
    pdf.setFont('helvetica', 'bold'); pdf.text('Jours de présence', 10, y); y += 5;

    const dernierJour = new Date(annee, moisIndex + 1, 0).getDate();
    const colWidth = Math.min(6, 180 / (dernierJour + 4));
    const rowHeight = 8, startX = 10;

    pdf.setFillColor(36, 99, 140); pdf.rect(startX, y, 25, rowHeight, 'F');
    pdf.setTextColor(255, 255, 255); pdf.setFontSize(7); pdf.text('Jours', startX + 2, y + 5);
    pdf.setTextColor(0, 0, 0); pdf.setFontSize(6);

    for (let i = 1; i <= dernierJour; i++) {
        const d = new Date(annee, moisIndex, i).getDay();
        const isWE = d === 0 || d === 6;
        const isFe = data.calendar.feries.includes(i);
        let bg = [224, 224, 224];
        if (isFe) bg = [255, 235, 59]; else if (isWE) bg = [200, 200, 200];
        pdf.setFillColor(...bg);
        const x = startX + 25 + (i - 1) * colWidth;
        pdf.rect(x, y, colWidth, rowHeight, 'FD');
        pdf.text(i.toString(), x + 1, y + 5);
    }

    const typesPDF = [
        { key: 'presence', label: 'Présence', color: [200, 230, 201] },
        { key: 'maladie',  label: 'Maladie',  color: [255, 204, 128] },
        { key: 'conges',   label: 'Congés',   color: [144, 202, 249] },
        { key: 'weekend',  label: 'WE/Fériés',color: [240, 240, 240] }
    ];

    typesPDF.forEach(type => {
        y += rowHeight;
        pdf.rect(startX, y, 25, rowHeight); pdf.setFontSize(7); pdf.text(type.label, startX + 2, y + 5);
        pdf.setFontSize(6);
        for (let jour = 1; jour <= dernierJour; jour++) {
            const d = new Date(annee, moisIndex, jour).getDay();
            const isWE = d === 0 || d === 6;
            const isFe = data.calendar.feries.includes(jour);
            const hasMark = data.calendar[type.key].includes(jour);
            let bg = [255, 255, 255], symbol = '';
            if (type.key === 'weekend') {
                if (isFe)      { bg = [255, 235, 59]; symbol = 'F'; }
                else if (isWE) { bg = [240, 240, 240]; }
            } else if (hasMark) {
                bg = type.color;
                symbol = { presence: 'X', maladie: 'M', conges: 'C' }[type.key];
            }
            const x = startX + 25 + (jour - 1) * colWidth;
            pdf.setFillColor(...bg); pdf.rect(x, y, colWidth, rowHeight, 'FD');
            if (symbol) pdf.text(symbol, x + 1, y + 5);
        }
    });

    y += rowHeight + 5;
    pdf.setFontSize(8);
    pdf.text('X=Présence M=Maladie C=Congés F=Férié', 10, y);
    pdf.text(`Total: ${data.totalJours} jours`, 150, y);

    y += 10;
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11);
    pdf.text('Missions réalisées :', 10, y); y += 5;
    pdf.rect(10, y, 190, 30); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10);
    pdf.text(pdf.splitTextToSize(data.missions || '-', 185), 12, y + 7);

    y += 35;
    pdf.setFont('helvetica', 'bold'); pdf.text('Problèmes rencontrés :', 10, y); y += 5;
    pdf.rect(10, y, 190, 25); pdf.setFont('helvetica', 'normal');
    pdf.text(pdf.splitTextToSize(data.problemes || '-', 185), 12, y + 7);

    y += 30;
    pdf.setFont('helvetica', 'bold'); pdf.text('Planning du mois suivant :', 10, y); y += 5;
    pdf.rect(10, y, 190, 25); pdf.setFont('helvetica', 'normal');
    pdf.text(pdf.splitTextToSize(data.planning || '-', 185), 12, y + 7);

    y += 35;
    pdf.rect(10, y, 95, 25); pdf.rect(105, y, 95, 25);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10);
    pdf.text('Date et Visa ANSE TECHNOLOGY :', 12, y + 7);
    pdf.text('Date et Visa Client :', 107, y + 7);

    const pdfData = pdf.output('datauristring');

    const craInfo = {
        id: Date.now(), employeeId: user.id, employeeName: user.name,
        mois: data.mois, moisIndex, annee: data.annee,
        dateCreation: new Date().toISOString(),
        totalJours: data.totalJours, pdfData,
        status: 'Soumis', societe: data.societe, projet: data.projet
    };

    const mesCRAs = JSON.parse(localStorage.getItem(`cra_employee_${user.id}`) || '[]');
    mesCRAs.push(craInfo);
    localStorage.setItem(`cra_employee_${user.id}`, JSON.stringify(mesCRAs));

    const allCRAs = JSON.parse(localStorage.getItem('all_cras') || '[]');
    allCRAs.push(craInfo);
    localStorage.setItem('all_cras', JSON.stringify(allCRAs));

    const notifs = JSON.parse(localStorage.getItem('admin_notifications') || '[]');
    notifs.push({
        id: Date.now(), type: 'cra',
        message: `${user.name} a soumis un CRA pour ${data.mois} ${data.annee}`,
        employeeId: user.id, employeeName: user.name,
        craId: craInfo.id, date: new Date().toISOString(), lu: false
    });
    localStorage.setItem('admin_notifications', JSON.stringify(notifs));

    pdf.save(`CRA_${data.concepteur}_${data.mois}_${data.annee}.pdf`);
    showToast('CRA soumis et téléchargé avec succès !', 'success');

    resetCRAForm();
    showSection('cra');
    loadEmployeeCRAs();
}

function resetCRAForm() {
    const moisSelect  = document.getElementById('craMois');
    const anneeSelect = document.getElementById('craAnnee');
    if (moisSelect)  moisSelect.value  = '';
    if (anneeSelect) anneeSelect.value = '2026';

    ['craSociete', 'craProjet', 'craAdresse', 'craChefProjet', 'craMissions', 'craProblemes', 'craPlanning']
        .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });

    const calendarGrid  = document.getElementById('craCalendar');
    const calendarTitle = document.getElementById('craCalendarTitle');
    const craTotalJours = document.getElementById('craTotalJours');
    if (calendarGrid)  calendarGrid.innerHTML = '<div class="calendar-placeholder">Veuillez sélectionner un mois et une année</div>';
    if (calendarTitle) calendarTitle.textContent = 'Sélectionnez un mois et une année';
    if (craTotalJours) craTotalJours.textContent = '0';
    craCalendarData = { presence: [], maladie: [], conges: [], weekend: [], feries: [] };
}

function loadEmployeeCRAs() {
    const container = document.getElementById('craList');
    if (!container) return;

    const monthFilter = document.getElementById('craHistoryMonth')?.value || 'all';
    const yearFilter  = document.getElementById('craHistoryYear')?.value  || 'all';

    let mesCRAs = JSON.parse(localStorage.getItem(`cra_employee_${user.id}`) || '[]')
        .filter(cra => {
            const monthMatch = monthFilter === 'all' || cra.moisIndex === parseInt(monthFilter);
            const yearMatch  = yearFilter  === 'all' || cra.annee     === parseInt(yearFilter);
            return monthMatch && yearMatch;
        });

    if (mesCRAs.length === 0) {
        container.innerHTML = '<li class="empty-message">Aucun CRA trouvé pour cette période</li>';
        return;
    }

    container.innerHTML = mesCRAs.map(cra => `
        <li>
            <div class="item-header">
                <span class="item-title"><i class="fas fa-chart-line" style="color:var(--color-2);margin-right:8px;"></i>CRA ${cra.mois} ${cra.annee || ''}</span>
                <button class="btn-download" onclick="downloadCRA(${cra.id})">
                    <i class="fas fa-download"></i>
                </button>
            </div>
            <div class="item-detail">${cra.totalJours} jours travaillés${cra.societe ? ' • ' + cra.societe : ''}</div>
        </li>`).join('');
}

function downloadCRA(craId) {
    const mesCRAs = JSON.parse(localStorage.getItem(`cra_employee_${user.id}`) || '[]');
    const cra = mesCRAs.find(c => c.id === craId);
    if (!cra || !cra.pdfData) { showToast('PDF non disponible', 'error'); return; }
    const a = document.createElement('a');
    a.href = cra.pdfData;
    a.download = `CRA_${cra.employeeName}_${cra.mois}_${cra.annee}.pdf`;
    document.body.appendChild(a); a.click(); a.remove();
}

// ==========================================
// CHARGEMENT DONNÉES (CONGÉS, CRA, PAIES)
// ==========================================
function loadLeaves(allLeaves) {
    const userLeaves = allLeaves.filter(l => l.employee === user.name);
    const leavesList = document.getElementById("leavesList");
    const recentLeaves = document.getElementById("recentLeaves");

    if (leavesList) {
        if (userLeaves.length === 0) {
            leavesList.innerHTML = '<li class="empty-message">Aucune demande de congé</li>';
        } else {
            leavesList.innerHTML = '';
            userLeaves.forEach(leave => {
                const cls = leave.status === "En attente" ? "status-pending" : "status-approved";
                const li = document.createElement('li');
                li.innerHTML = `<div class="item-header">
                    <span class="item-title">${leave.type}</span>
                    <span class="status-badge ${cls}">${leave.status}</span>
                </div>`;
                leavesList.appendChild(li);
            });
        }
    }

    if (recentLeaves) {
        if (userLeaves.length === 0) {
            recentLeaves.innerHTML = '<li class="empty-message">Aucune demande récente</li>';
        } else {
            recentLeaves.innerHTML = '';
            userLeaves.slice(0, 3).forEach(leave => {
                const li = document.createElement('li');
                li.innerHTML = `<strong>${leave.type}</strong> — ${leave.status}`;
                recentLeaves.appendChild(li);
            });
        }
    }
}

function loadCRA(allCRA) {
    const userCRA   = allCRA.filter(c => c.employee === user.name);
    const craList   = document.getElementById("craList");
    const recentCRA = document.getElementById("recentCRA");

    if (craList && userCRA.length === 0) {
        craList.innerHTML = '<li class="empty-message">Aucun CRA soumis</li>';
    } else if (craList) {
        craList.innerHTML = '';
        userCRA.forEach(cra => {
            const li = document.createElement('li');
            li.innerHTML = `<div class="item-header"><span class="item-title">CRA ${cra.month}</span></div>`;
            craList.appendChild(li);
        });
    }

    if (recentCRA) {
        if (userCRA.length === 0) {
            recentCRA.innerHTML = '<li class="empty-message">Aucun CRA récent</li>';
        } else {
            recentCRA.innerHTML = '';
            userCRA.slice(0, 3).forEach(cra => {
                const li = document.createElement('li');
                li.innerHTML = `<strong>CRA</strong> — ${cra.month}`;
                recentCRA.appendChild(li);
            });
        }
    }
}

function loadPayrolls(allPayrolls) {
    const userPayrolls = allPayrolls.filter(p => p.employee === user.name);
    const payrollsList = document.getElementById("payrollsList");
    if (!payrollsList) return;

    if (userPayrolls.length === 0) {
        payrollsList.innerHTML = '<li class="empty-message">Aucune fiche de paie disponible</li>';
    } else {
        payrollsList.innerHTML = '';
        userPayrolls.forEach(payroll => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="item-header">
                    <span class="item-title">
                        <i class="fas fa-file-invoice-dollar" style="color:var(--color-2);margin-right:8px;"></i>
                        Fiche de paie — ${payroll.month}
                    </span>
                    <button class="btn-download" onclick="downloadPayroll('${payroll.month}')">
                        <i class="fas fa-download"></i>
                    </button>
                </div>`;
            payrollsList.appendChild(li);
        });
    }
}

function updateStats(data) {
    // Sécurité : les IDs totalLeaves/totalCRA/totalPayrolls peuvent ne plus exister dans le nouveau HTML
    const safe = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    safe("totalLeaves",   data.leaves.filter(l => l.employee === user.name).length);
    safe("totalCRA",      data.cra.filter(c => c.employee === user.name).length);
    safe("totalPayrolls", data.payrolls.filter(p => p.employee === user.name).length);
}

// ==========================================
// MESSAGERIE
// ==========================================
function initEmployeeMessaging() {
    loadEmployeeConversations();
    startEmployeeMessageListener();
}

function loadEmployeeConversations() {
    const container = document.getElementById('employeeChatMessages');
    if (!container) return;

    let conversations = JSON.parse(localStorage.getItem('conversations') || '[]');
    let conversation  = conversations.find(c =>
        c.participants.includes(user.id) && c.participants.includes(1)
    );

    if (!conversation) {
        conversation = {
            id: 'conv_' + user.id + '_1',
            participants: [user.id, 1],
            participantNames: [user.name, "Louna Cloman"],
            messages: []
        };
        conversations.push(conversation);
        localStorage.setItem('conversations', JSON.stringify(conversations));
    }

    displayEmployeeMessages(conversation.messages);
}

function displayEmployeeMessages(messages) {
    const container = document.getElementById('employeeChatMessages');
    if (!container) return;

    if (messages.length === 0) {
        container.innerHTML = '<div class="empty-message">Envoyez un message à la RH</div>';
        return;
    }

    container.innerHTML = messages.map(msg => {
        const isMe = msg.senderId === user.id;
        return `
        <div class="chat-message ${isMe ? 'employee' : 'admin'}">
            <div class="chat-message-header">${isMe ? 'Vous' : msg.senderName}</div>
            <div>${escapeHtml(msg.text)}</div>
            <div class="chat-message-time">${formatTime(msg.timestamp)}</div>
        </div>`;
    }).join('');

    container.scrollTop = container.scrollHeight;
}

function sendEmployeeMessage() {
    const input = document.getElementById('employeeMessageInput');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    const message = {
        id: Date.now(), senderId: user.id, senderName: user.name,
        senderRole: 'employee', text,
        timestamp: new Date().toISOString(), read: false
    };

    const conversations = JSON.parse(localStorage.getItem('conversations') || '[]');
    const idx = conversations.findIndex(c =>
        c.participants.includes(user.id) && c.participants.includes(1)
    );

    if (idx !== -1) {
        conversations[idx].messages.push(message);
        localStorage.setItem('conversations', JSON.stringify(conversations));

        const adminNotifications = JSON.parse(localStorage.getItem('notifications_1') || '[]');
        adminNotifications.push({
            id: Date.now(), type: 'message',
            message: `Nouveau message de ${user.name}`,
            timestamp: new Date().toISOString(), read: false
        });
        localStorage.setItem('notifications_1', JSON.stringify(adminNotifications));
        localStorage.setItem('lastMessage', JSON.stringify({
            conversationId: conversations[idx].id, message, timestamp: Date.now()
        }));
    }

    input.value = '';
    if (idx !== -1) displayEmployeeMessages(conversations[idx].messages);
}

function handleEnterKey(event) {
    if (event.key === 'Enter') sendEmployeeMessage();
}

function startEmployeeMessageListener() {
    setInterval(() => {
        const conversations = JSON.parse(localStorage.getItem('conversations') || '[]');
        const conv = conversations.find(c =>
            c.participants.includes(user.id) && c.participants.includes(1)
        );
        if (conv) displayEmployeeMessages(conv.messages);
    }, 2000);

    window.addEventListener('storage', (e) => {
        if (e.key === 'lastMessage' || e.key === 'conversations') {
            const conversations = JSON.parse(localStorage.getItem('conversations') || '[]');
            const conv = conversations.find(c =>
                c.participants.includes(user.id) && c.participants.includes(1)
            );
            if (conv) displayEmployeeMessages(conv.messages);
        }
    });
}

// ==========================================
// UTILITAIRES
// ==========================================
function formatDate(dateString) {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric'
    });
}

function formatTime(timestamp) {
    const date = new Date(timestamp), now = new Date(), diff = now - date;
    if (diff < 60000)    return 'À l\'instant';
    if (diff < 3600000)  return `Il y a ${Math.floor(diff / 60000)} min`;
    if (diff < 86400000) return `Il y a ${Math.floor(diff / 3600000)}h`;
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==========================================
// RACCOURCIS NAVIGATION
// ==========================================
function showLeaveForm()  { showSection('leave-form'); }
function showCRAForm()    { showSection('cra-form');   }

function downloadPayroll(month) {
    showToast(`Téléchargement de la fiche de paie — ${month}`, 'info');
}

function logout() {
    if (confirm("Êtes-vous sûr de vouloir vous déconnecter ?")) {
        localStorage.removeItem("user");
        window.location.href = "login.html";
    }
}

// Écoute des mises à jour CRA depuis l'admin
window.addEventListener('storage', function (e) {
    if (e.key === 'all_cras') loadEmployeeCRAs();
});