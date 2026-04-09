// ==========================================
// ADMIN RH - VERSION COMPLÈTE REWORK
// ==========================================

const user = JSON.parse(localStorage.getItem("user"));
if (!user || user.role !== "admin") {
    window.location.href = "login.html";
}

// Variables globales
let currentEmployee = null;
let currentProcessingLeave = null;
let currentConversationId = null;
let allEmployees = [];
let allLeaves = [];
let allCRA = [];
let conversations = [];
// ==========================================
// GESTION DU PROFIL ADMIN
// ==========================================
function showProfileModal() {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return;
    
    // Afficher les infos
    document.getElementById('profileAvatar').textContent = user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    document.getElementById('profileNameDisplay').textContent = user.name;
    document.getElementById('profileEmailDisplay').textContent = user.email;
    document.getElementById('profileName').value = user.name;
    document.getElementById('profileEmail').value = user.email;
    
    // Réinitialiser les mots de passe
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
    
    document.getElementById('profileModal').classList.add('show');
}

function closeProfileModal() {
    document.getElementById('profileModal').classList.remove('show');
}

function saveProfile() {
    const currentPass = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirmPass = document.getElementById('confirmPassword').value;
    
    // Si aucun champ de mot de passe rempli, juste fermer
    if (!currentPass && !newPass && !confirmPass) {
        closeProfileModal();
        return;
    }
    
    // Validation
    if (!currentPass || !newPass || !confirmPass) {
        alert('Veuillez remplir tous les champs de mot de passe');
        return;
    }
    
    if (newPass.length < 6) {
        alert('Le nouveau mot de passe doit contenir au moins 6 caractères');
        return;
    }
    
    if (newPass !== confirmPass) {
        alert('Les nouveaux mots de passe ne correspondent pas');
        return;
    }
    
    // Vérifier le mot de passe actuel
    const user = JSON.parse(localStorage.getItem("user"));
    const users = JSON.parse(localStorage.getItem("users_data")) || [];
    const currentUser = users.find(u => u.id === user.id);
    
    if (!currentUser || currentUser.password !== currentPass) {
        alert('Mot de passe actuel incorrect');
        return;
    }
    
    // Mettre à jour le mot de passe
    currentUser.password = newPass;
    user.password = newPass;
    
    // Sauvegarder
    localStorage.setItem("users_data", JSON.stringify(users));
    localStorage.setItem("user", JSON.stringify(user));
    
    alert('✅ Mot de passe modifié avec succès !');
    closeProfileModal();
}
// ==========================================
// UPLOAD RAPIDE DE DOCUMENTS
// ==========================================

let quickUploadData = {
    step: 1,
    employeeId: null,
    employeeName: null,
    docType: null,
    docName: null,
    file: null
};

function showQuickUploadModal() {
    // Réinitialiser
    quickUploadData = { step: 1, employeeId: null, employeeName: null, docType: null, docName: null, file: null };
    
    // Réinitialiser l'UI
    document.getElementById('uploadStep1').classList.remove('hidden');
    document.getElementById('uploadStep2').classList.add('hidden');
    document.getElementById('uploadStep3').classList.add('hidden');
    document.getElementById('quickUploadEmployeeSearch').value = '';
    document.getElementById('quickDocName').value = '';
    document.getElementById('quickSelectedFile').classList.remove('show');
    document.getElementById('quickDocFile').value = '';
    
    // Mettre à jour les indicateurs d'étape
    updateStepIndicators(1);
    
    // Charger la liste des employés
    loadQuickUploadEmployeeList();
    
    // Mettre à jour les boutons
    document.getElementById('btnPrev').style.display = 'none';
    document.getElementById('btnNext').style.display = 'inline-flex';
    document.getElementById('btnSubmit').style.display = 'none';
    
    document.getElementById('quickUploadModal').classList.add('show');
}

function closeQuickUploadModal() {
    document.getElementById('quickUploadModal').classList.remove('show');
}

function loadQuickUploadEmployeeList() {
    const container = document.getElementById('quickUploadEmployeeList');
    const search = document.getElementById('quickUploadEmployeeSearch').value.toLowerCase();
    
    let filtered = allEmployees.filter(emp => 
        emp.name.toLowerCase().includes(search) || 
        emp.poste.toLowerCase().includes(search) ||
        emp.departement.toLowerCase().includes(search)
    );
    
    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-message" style="padding: 30px;">Aucun employé trouvé</div>';
        return;
    }
    
    container.innerHTML = filtered.map(emp => {
        const initials = emp.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        const isSelected = quickUploadData.employeeId === emp.id ? 'selected' : '';
        
        return `
            <div class="employee-select-item ${isSelected}" onclick="selectQuickUploadEmployee(${emp.id}, '${emp.name}')">
                <div class="employee-select-avatar">${initials}</div>
                <div class="employee-select-info">
                    <h5>${emp.name}</h5>
                    <p>${emp.poste} • ${emp.departement}</p>
                </div>
                ${isSelected ? '<i class="fas fa-check-circle" style="color: var(--color-1); font-size: 20px;"></i>' : ''}
            </div>
        `;
    }).join('');
}

function filterQuickUploadEmployees() {
    loadQuickUploadEmployeeList();
}

function selectQuickUploadEmployee(employeeId, employeeName) {
    quickUploadData.employeeId = employeeId;
    quickUploadData.employeeName = employeeName;
    loadQuickUploadEmployeeList(); // Rafraîchir pour montrer la sélection
}

function updateStepIndicators(currentStep) {
    for (let i = 1; i <= 3; i++) {
        const stepEl = document.getElementById(`step${i}`);
        const lineEl = i < 3 ? document.querySelector(`.step-line:nth-of-type(${i})`) : null;
        
        if (i < currentStep) {
            stepEl.classList.add('completed');
            stepEl.classList.remove('active');
            stepEl.innerHTML = '<i class="fas fa-check"></i>';
            if (lineEl) lineEl.classList.add('completed');
        } else if (i === currentStep) {
            stepEl.classList.add('active');
            stepEl.classList.remove('completed');
            stepEl.textContent = i;
            if (lineEl) lineEl.classList.remove('completed');
        } else {
            stepEl.classList.remove('active', 'completed');
            stepEl.textContent = i;
            if (lineEl) lineEl.classList.remove('completed');
        }
    }
}

function nextUploadStep() {
    if (quickUploadData.step === 1) {
        if (!quickUploadData.employeeId) {
            alert('Veuillez sélectionner un employé');
            return;
        }
        
        // Passer à l'étape 2
        document.getElementById('uploadStep1').classList.add('hidden');
        document.getElementById('uploadStep2').classList.remove('hidden');
        document.getElementById('selectedEmployeeDisplay').innerHTML = `
            <i class="fas fa-user"></i>
            <span>${quickUploadData.employeeName}</span>
        `;
        
        quickUploadData.step = 2;
        updateStepIndicators(2);
        document.getElementById('btnPrev').style.display = 'inline-flex';
        
    } else if (quickUploadData.step === 2) {
        // Récupérer le type sélectionné
        const selectedType = document.querySelector('input[name="quickDocType"]:checked');
        if (!selectedType) {
            alert('Veuillez sélectionner un type de document');
            return;
        }
        
        quickUploadData.docType = selectedType.value;
        quickUploadData.docName = document.getElementById('quickDocName').value || getDefaultDocName(selectedType.value);
        
        // Passer à l'étape 3
        document.getElementById('uploadStep2').classList.add('hidden');
        document.getElementById('uploadStep3').classList.remove('hidden');
        
        // Mettre à jour le résumé
        const typeLabels = {
            contrat: 'Contrat de travail',
            avenant: 'Avenant',
            attestation: 'Attestation',
            fiche_poste: 'Fiche de poste',
            reglement: 'Règlement intérieur',
            autre: 'Autre document'
        };
        
        document.getElementById('summaryEmployee').textContent = quickUploadData.employeeName;
        document.getElementById('summaryType').textContent = typeLabels[quickUploadData.docType];
        document.getElementById('summaryDocName').textContent = quickUploadData.docName;
        
        quickUploadData.step = 3;
        updateStepIndicators(3);
        document.getElementById('btnNext').style.display = 'none';
        document.getElementById('btnSubmit').style.display = 'inline-flex';
    }
}

function prevUploadStep() {
    if (quickUploadData.step === 2) {
        document.getElementById('uploadStep2').classList.add('hidden');
        document.getElementById('uploadStep1').classList.remove('hidden');
        quickUploadData.step = 1;
        updateStepIndicators(1);
        document.getElementById('btnPrev').style.display = 'none';
        
    } else if (quickUploadData.step === 3) {
        document.getElementById('uploadStep3').classList.add('hidden');
        document.getElementById('uploadStep2').classList.remove('hidden');
        quickUploadData.step = 2;
        updateStepIndicators(2);
        document.getElementById('btnNext').style.display = 'inline-flex';
        document.getElementById('btnSubmit').style.display = 'none';
    }
}

function getDefaultDocName(type) {
    const defaults = {
        contrat: 'Contrat de travail',
        avenant: 'Avenant au contrat',
        attestation: 'Attestation',
        fiche_poste: 'Fiche de poste',
        reglement: 'Règlement intérieur',
        autre: 'Document'
    };
    return defaults[type] || 'Document';
}

function handleQuickFileSelect(input) {
    if (input.files && input.files[0]) {
        quickUploadData.file = input.files[0];
        
        const display = document.getElementById('quickSelectedFile');
        display.innerHTML = `
            <i class="fas fa-file-check"></i>
            <div class="file-info">
                <h5>${quickUploadData.file.name}</h5>
                <p>${(quickUploadData.file.size / 1024).toFixed(1)} Ko</p>
            </div>
            <button onclick="clearQuickFile()" style="margin-left: auto; background: none; border: none; color: #ef4444; cursor: pointer;">
                <i class="fas fa-times"></i>
            </button>
        `;
        display.classList.add('show');
    }
}

function clearQuickFile() {
    quickUploadData.file = null;
    document.getElementById('quickDocFile').value = '';
    document.getElementById('quickSelectedFile').classList.remove('show');
}

function submitQuickUpload() {
    if (!quickUploadData.file) {
        alert('Veuillez sélectionner un fichier');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const doc = {
            id: Date.now().toString(),
            type: quickUploadData.docType,
            name: quickUploadData.docName,
            filename: quickUploadData.file.name,
            size: quickUploadData.file.size,
            data: e.target.result,
            date: new Date().toISOString(),
            uploadedBy: user.id,
            source: 'admin'
        };
        
        // Sauvegarder dans localStorage (même structure que employeView)
        const key = `documents_admin_${quickUploadData.employeeId}`;
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.push(doc);
        localStorage.setItem(key, JSON.stringify(existing));
        
        // Notifier l'employé
        const notifications = JSON.parse(localStorage.getItem(`notifications_${quickUploadData.employeeId}`) || '[]');
        notifications.push({
            id: Date.now(),
            type: 'document',
            message: `Nouveau document déposé : ${quickUploadData.docName}`,
            documentId: doc.id,
            date: new Date().toISOString(),
            read: false
        });
        localStorage.setItem(`notifications_${quickUploadData.employeeId}`, JSON.stringify(notifications));
        
        // Fermer et confirmer
        closeQuickUploadModal();
        showNotification(`Document déposé pour ${quickUploadData.employeeName}`, 'success');
        
        // Événement pour rafraîchir si on est sur la page employé
        window.dispatchEvent(new StorageEvent('storage', {
            key: key
        }));
    };
    
    reader.readAsDataURL(quickUploadData.file);
}
// ==========================================
// INITIALISATION
// ==========================================
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById("adminName").textContent = `Connecté : ${user.name}`;
    
    // Charger les données
    loadAllData();
    
    // Initialiser la messagerie
    initMessaging();
    
    // Démarrer les vérifications périodiques
    startNotificationCheck();
    
    // Écouter les événements storage pour temps réel
    window.addEventListener('storage', handleStorageChange);
});

// ==========================================
// CHARGEMENT DES DONNÉES
// ==========================================
async function loadAllData() {
    try {
        const response = await fetch('./data.json');
        const data = await response.json();
        
        allEmployees = data.employees || [];
        
        // Fusionner avec localStorage pour les nouveaux employés
        const localEmployees = JSON.parse(localStorage.getItem('local_employees') || '[]');
        allEmployees = [...allEmployees, ...localEmployees];
        
        // Charger les congés
        allLeaves = [
            ...(data.leaves || []),
            ...(JSON.parse(localStorage.getItem('pending_leaves') || '[]')),
            ...(JSON.parse(localStorage.getItem('all_leaves') || '[]'))
        ];
        
        // Dédupliquer les congés
        allLeaves = allLeaves.filter((leave, index, self) => 
            index === self.findIndex(l => l.id === leave.id)
        );
        
        // Charger les CRA
        allCRA = JSON.parse(localStorage.getItem('all_cras') || '[]');
        
        // Charger les conversations
        conversations = JSON.parse(localStorage.getItem('conversations') || '[]');
        
        // Mettre à jour les badges
        updateNotificationBadges();
        
        // Initialiser les filtres
        initFilters();
        
        // Charger les sections si elles sont actives
        if (document.getElementById('section-employees').classList.contains('active')) {
            loadEmployeesList();
        }
        if (document.getElementById('section-leaves').classList.contains('active')) {
            loadLeavesList();
        }
        if (document.getElementById('section-cra').classList.contains('active')) {
            loadCRAList();
        }
        if (document.getElementById('section-messaging').classList.contains('active')) {
            loadConversationsList();
        }
        
    } catch (error) {
        console.error("Erreur chargement données:", error);
    }
}

function initFilters() {
    // Remplir le filtre départements
    const depts = [...new Set(allEmployees.map(e => e.departement))];
    const deptSelect = document.getElementById('filterDept');
    if (deptSelect) {
        deptSelect.innerHTML = '<option value="">Tous les départements</option>' + 
            depts.map(d => `<option value="${d}">${d}</option>`).join('');
    }
    
    // Remplir le filtre employés CRA
    const empSelect = document.getElementById('craEmployeeFilter');
    if (empSelect) {
        empSelect.innerHTML = '<option value="all">Tous les employés</option>' +
            allEmployees.map(e => `<option value="${e.id}">${e.name}</option>`).join('');
    }
}

// ==========================================
// NAVIGATION ET BADGES
// ==========================================
function showSection(sectionName, chipElement) {
    // Masquer toutes les sections
    document.querySelectorAll('.section-content').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    
    // Activer la section demandée
    document.getElementById(`section-${sectionName}`).classList.add('active');
    if (chipElement) chipElement.classList.add('active');
    
    // Réinitialiser le badge si clic sur chip avec notification
    const badge = chipElement?.querySelector('.chip-badge');
    if (badge && badge.classList.contains('show')) {
        badge.classList.remove('show');
        badge.textContent = '0';
        
        // Marquer comme lu dans localStorage
        markNotificationsAsRead(sectionName);
    }
    
    // Charger le contenu spécifique
    switch(sectionName) {
        case 'employees':
            loadEmployeesList();
            break;
        case 'leaves':
            loadLeavesList();
            break;
        case 'cra':
            loadCRAList();
            break;
        case 'messaging':
            loadConversationsList();
            break;
    }
}

function updateNotificationBadges() {
    // Compter les nouveaux employés (créés récemment)
    const newEmployees = allEmployees.filter(e => {
        if (!e._creeLe) return false;
        const created = new Date(e._creeLe);
        return (Date.now() - created) < 24 * 60 * 60 * 1000; // 24h
    });
    updateBadge('badgeEmployees', newEmployees.length);

   const pendingLeaves = allLeaves.filter(l => l.status === 'En attente');
    updateDashboardBadge('dashBadgeLeaves', pendingLeaves.length);
    
    const today = new Date().toDateString();
    const newCRA = allCRA.filter(c => {
        const craDate = new Date(c.dateCreation).toDateString();
        return craDate === today;
    });
    updateDashboardBadge('dashBadgeCRA', newCRA.length);
    
    const unreadMessages = conversations.reduce((total, conv) => {
        return total + conv.messages.filter(m => !m.read && m.senderRole === 'employee').length;
    }, 0);
    updateDashboardBadge('dashBadgeMessaging', unreadMessages);
}

function updateDashboardBadge(badgeId, count) {
    const badge = document.getElementById(badgeId);
    if (!badge) return;
    
    if (count > 0) {
        badge.textContent = count > 99 ? '99+' : count;
        badge.classList.add('show');
    } else {
        badge.classList.remove('show');
    }
}
    // Compter les congés en attente
    const pendingLeaves = allLeaves.filter(l => l.status === 'En attente');
    updateBadge('badgeLeaves', pendingLeaves.length);
    
    // Compter les nouveaux CRA (soumis aujourd'hui)
    const today = new Date().toDateString();
    const newCRA = allCRA.filter(c => {
        const craDate = new Date(c.dateCreation).toDateString();
        return craDate === today;
    });
    updateBadge('badgeCRA', newCRA.length);
    
    // Compter les messages non lus
    const unreadMessages = conversations.reduce((total, conv) => {
        return total + conv.messages.filter(m => !m.read && m.senderRole === 'employee').length;
    }, 0);
    updateBadge('badgeMessaging', unreadMessages);

function updateBadge(badgeId, count) {
    const badge = document.getElementById(badgeId);
    if (!badge) return;
    
    if (count > 0) {
        badge.textContent = count > 99 ? '99+' : count;
        badge.classList.add('show');
    } else {
        badge.classList.remove('show');
    }
}

function markNotificationsAsRead(type) {
    // Logique pour marquer comme lu selon le type
    const now = new Date().toISOString();
    localStorage.setItem(`last_read_${type}`, now);
}

function startNotificationCheck() {
    // Vérifier toutes les 5 secondes
    setInterval(() => {
        loadAllData();
    }, 5000);
}

function handleStorageChange(e) {
    if (['pending_leaves', 'all_cras', 'conversations'].includes(e.key)) {
        loadAllData();
    }
}

// ==========================================
// SECTION EMPLOYÉS
// ==========================================
function loadEmployeesList() {
    const grid = document.getElementById('employeesGrid');
    if (!grid) return;
    
    const search = document.getElementById('searchEmployee')?.value.toLowerCase() || '';
    const deptFilter = document.getElementById('filterDept')?.value || '';
    
    let filtered = allEmployees.filter(emp => {
        const matchSearch = emp.name.toLowerCase().includes(search) || 
                           emp.poste.toLowerCase().includes(search);
        const matchDept = !deptFilter || emp.departement === deptFilter;
        return matchSearch && matchDept;
    });
    
    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-message">Aucun employé trouvé</div>';
        return;
    }
    
    grid.innerHTML = filtered.map(emp => {
        const initials = emp.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        return `
            <div class="employee-card" onclick="viewEmployee(${emp.id})">
                <div class="employee-header">
                    <div class="employee-avatar">${initials}</div>
                    <div class="employee-info">
                        <h4>${emp.name}</h4>
                        <p>${emp.poste}</p>
                    </div>
                </div>
                <div class="employee-meta">
                    <span><i class="fas fa-building"></i> ${emp.departement}</span>
                    <span><i class="fas fa-envelope"></i> ${emp.email}</span>
                </div>
                <div class="employee-actions" onclick="event.stopPropagation()">
                    <button class="btn-view-emp" onclick="viewEmployee(${emp.id})">
                        <i class="fas fa-eye"></i> Voir
                    </button>
                    <button class="btn-delete-emp" onclick="confirmDeleteEmployee(${emp.id}, '${emp.name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function filterEmployees() {
    loadEmployeesList();
}

function viewEmployee(employeeId) {
    window.location.href = `employeView.html?id=${employeeId}`;
}

// ==========================================
// AJOUT EMPLOYÉ
// ==========================================
function showAddEmployeeModal() {
    document.getElementById('addEmployeeModal').classList.add('show');
    // Date d'entrée par défaut = aujourd'hui
    document.getElementById('newEmployeeDate').valueAsDate = new Date();
}

function closeAddEmployeeModal() {
    document.getElementById('addEmployeeModal').classList.remove('show');
    document.getElementById('addEmployeeForm').reset();
}

function submitNewEmployee() {
    const form = document.getElementById('addEmployeeForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const newEmployee = {
        id: Date.now(),
        name: document.getElementById('newEmployeeName').value,
        email: document.getElementById('newEmployeeEmail').value,
        telephone: document.getElementById('newEmployeePhone').value,
        poste: document.getElementById('newEmployeePoste').value,
        departement: document.getElementById('newEmployeeDept').value,
        salaire: parseInt(document.getElementById('newEmployeeSalary').value) || 0,
        dateEntree: document.getElementById('newEmployeeDate').value,
        _creeLe: new Date().toISOString()
    };
    
    // Sauvegarder dans localStorage (simulation)
    const localEmployees = JSON.parse(localStorage.getItem('local_employees') || '[]');
    localEmployees.push(newEmployee);
    localStorage.setItem('local_employees', JSON.stringify(localEmployees));
    
    // Ajouter aussi aux users pour connexion
    const newUser = {
        id: newEmployee.id,
        email: newEmployee.email,
        password: document.getElementById('newEmployeePassword').value,
        role: 'employee',
        name: newEmployee.name
    };
    
    const localUsers = JSON.parse(localStorage.getItem('local_users') || '[]');
    localUsers.push(newUser);
    localStorage.setItem('local_users', JSON.stringify(localUsers));
    
    // Mettre à jour la liste
    allEmployees.push(newEmployee);
    loadEmployeesList();
    
    // Fermer le modal
    closeAddEmployeeModal();
    
    // Notification
    showNotification('Employé créé avec succès !', 'success');
    
    // Incrémenter le badge
    updateBadge('badgeEmployees', 1);
}

function confirmDeleteEmployee(employeeId, employeeName) {
    if (confirm(`Êtes-vous sûr de vouloir supprimer ${employeeName} ?\nCette action est irréversible.`)) {
        // Supprimer de la liste
        allEmployees = allEmployees.filter(e => e.id !== employeeId);
        
        // Mettre à jour localStorage
        const localEmployees = JSON.parse(localStorage.getItem('local_employees') || '[]');
        const updated = localEmployees.filter(e => e.id !== employeeId);
        localStorage.setItem('local_employees', JSON.stringify(updated));
        
        loadEmployeesList();
        showNotification('Employé supprimé', 'success');
    }
}

// ==========================================
// SECTION CONGÉS
// ==========================================
function loadLeavesList() {
    const container = document.getElementById('leavesListContainer');
    if (!container) return;
    
    const monthFilter = document.getElementById('leavesMonthFilter')?.value || 'all';
    const statusFilter = document.getElementById('leavesStatusFilter')?.value || 'all';
    
    let filtered = allLeaves.filter(leave => {
        const leaveMonth = new Date(leave.dateDebut || leave.dateStart).getMonth();
        const monthMatch = monthFilter === 'all' || leaveMonth === parseInt(monthFilter);
        
        let statusMatch = true;
        if (statusFilter === 'pending') statusMatch = leave.status === 'En attente';
        else if (statusFilter === 'approved') statusMatch = leave.status === 'Validée';
        else if (statusFilter === 'rejected') statusMatch = leave.status === 'Refusée';
        
        return monthMatch && statusMatch;
    });
    
    // Trier par date (plus récent d'abord)
    filtered.sort((a, b) => new Date(b.dateDebut || b.dateStart) - new Date(a.dateDebut || a.dateStart));
    
    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-message">Aucune demande de congé trouvée</div>';
        return;
    }
    
    container.innerHTML = filtered.map(leave => {
        const statusClass = leave.status === 'En attente' ? 'pending' : 
                           leave.status === 'Validée' ? 'approved' : 'rejected';
        const statusLabel = leave.status === 'En attente' ? 'À traiter' : 
                           leave.status === 'Validée' ? 'Validé' : 'Refusé';
        
        return `
            <div class="leave-item-large ${statusClass}" onclick="openLeaveDecision(${leave.id})">
                <div class="leave-info">
                    <h4>${leave.employeeName || leave.employee}</h4>
                    <p><i class="fas fa-calendar"></i> ${formatDate(leave.dateDebut || leave.dateStart)} au ${formatDate(leave.dateFin || leave.dateEnd)}</p>
                    <p><i class="fas fa-tag"></i> ${leave.type} • ${leave.days || leave.nbJours} jours</p>
                </div>
                <span class="leave-status-badge ${statusClass}">${statusLabel}</span>
            </div>
        `;
    }).join('');
}

function openLeaveDecision(leaveId) {
    const leave = allLeaves.find(l => l.id === leaveId);
    if (!leave) return;
    
    currentProcessingLeave = leave;
    
    const modalBody = document.getElementById('decisionModalBody');
    modalBody.innerHTML = `
        <div class="decision-info">
            <p><strong>Employé :</strong> ${leave.employeeName || leave.employee}</p>
            <p><strong>Type :</strong> ${leave.type}</p>
            <p><strong>Période :</strong> ${formatDate(leave.dateDebut || leave.dateStart)} au ${formatDate(leave.dateFin || leave.dateEnd)}</p>
            <p><strong>Durée :</strong> ${leave.days || leave.nbJours} jours</p>
            <p><strong>Motif :</strong> ${leave.reason || leave.motif || 'Non spécifié'}</p>
            ${leave.pdfEmployee ? `<button class="btn-secondary" onclick="viewLeavePDF(${leave.id})"><i class="fas fa-eye"></i> Voir la demande</button>` : ''}
        </div>
        
        <div class="decision-form">
            <div class="form-group">
                <label>Décision :</label>
                <div class="radio-group">
                    <label class="radio-label">
                        <input type="radio" name="decision" value="Accordé" checked>
                        <span class="radio-custom"></span>
                        <span>✅ Accordé</span>
                    </label>
                    <label class="radio-label">
                        <input type="radio" name="decision" value="Refusé">
                        <span class="radio-custom"></span>
                        <span>❌ Refusé</span>
                    </label>
                </div>
            </div>
            
            <div class="form-group">
                <label>Commentaires :</label>
                <textarea id="managerComment" rows="3" class="form-control" placeholder="Commentaires optionnels..."></textarea>
            </div>
            
            <div class="form-group">
                <label>Signature du responsable :</label>
                <canvas id="managerSignature" width="400" height="150" style="border: 2px solid #ddd; border-radius: 8px; background: white;"></canvas>
                <button type="button" onclick="clearManagerSignature()" class="btn-small" style="margin-top: 8px;">
                    <i class="fas fa-eraser"></i> Effacer
                </button>
            </div>
            
            <div class="form-group">
                <label>Date de décision :</label>
                <input type="date" id="managerDate" class="form-control" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
    `;
    
    document.getElementById('decisionModal').classList.add('show');
    
    // Initialiser la signature après un court délai
    setTimeout(initManagerSignature, 100);
}

function closeDecisionModal() {
    document.getElementById('decisionModal').classList.remove('show');
    currentProcessingLeave = null;
}

async function submitDecision() {
    if (!currentProcessingLeave) return;
    
    const decision = document.querySelector('input[name="decision"]:checked')?.value;
    const comment = document.getElementById('managerComment')?.value || '';
    const date = document.getElementById('managerDate')?.value;
    
    // Vérifier signature
    const canvas = document.getElementById('managerSignature');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const pixelBuffer = new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
    const isEmpty = !pixelBuffer.some(color => color !== 0);
    
    if (isEmpty) {
        alert('Veuillez signer le formulaire');
        return;
    }
    
    const signature = canvas.toDataURL();
    
    // Mettre à jour la demande
    currentProcessingLeave.status = decision === 'Accordé' ? 'Validée' : 'Refusée';
    currentProcessingLeave.decision = decision;
    currentProcessingLeave.managerComment = comment;
    currentProcessingLeave.managerSignature = signature;
    currentProcessingLeave.managerDate = date;
    currentProcessingLeave.dateTraitement = new Date().toISOString();
    
    try {
        // Générer PDF final
        const { jsPDF } = window.jspdf;
        const pdfFinal = await generateLeavePDFFinal(currentProcessingLeave);
        currentProcessingLeave.pdfFinal = pdfFinal;
        
        // Sauvegarder dans all_leaves
        const allLeavesStorage = JSON.parse(localStorage.getItem('all_leaves') || '[]');
        allLeavesStorage.push(currentProcessingLeave);
        localStorage.setItem('all_leaves', JSON.stringify(allLeavesStorage));
        
        // Retirer de pending
        const pendingLeaves = JSON.parse(localStorage.getItem('pending_leaves') || '[]');
        const updatedPending = pendingLeaves.filter(l => l.id !== currentProcessingLeave.id);
        localStorage.setItem('pending_leaves', JSON.stringify(updatedPending));
        
        // Mettre à jour chez l'employé
        const empLeaves = JSON.parse(localStorage.getItem(`leaves_employee_${currentProcessingLeave.employeeId}`) || '[]');
        const empIndex = empLeaves.findIndex(l => l.id === currentProcessingLeave.id);
        if (empIndex !== -1) {
            empLeaves[empIndex] = currentProcessingLeave;
            localStorage.setItem(`leaves_employee_${currentProcessingLeave.employeeId}`, JSON.stringify(empLeaves));
        }
        
        // Notification employé
        const empNotifications = JSON.parse(localStorage.getItem(`notifications_${currentProcessingLeave.employeeId}`) || '[]');
        empNotifications.push({
            id: Date.now(),
            type: 'leave_response',
            message: `Votre demande de ${currentProcessingLeave.type} a été ${currentProcessingLeave.status.toLowerCase()}`,
            leaveId: currentProcessingLeave.id,
            date: new Date().toISOString(),
            read: false
        });
        localStorage.setItem(`notifications_${currentProcessingLeave.employeeId}`, JSON.stringify(empNotifications));
        
        closeDecisionModal();
        loadLeavesList();
        updateNotificationBadges();
        
        showNotification(`Décision enregistrée : ${decision}`, 'success');
        
    } catch (error) {
        console.error("Erreur:", error);
        alert('Erreur lors de la génération du PDF');
    }
}

async function generateLeavePDFFinal(data) {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    // Header
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Formulaire de demande de congé', 105, 20, { align: 'center' });
    
    let y = 40;
    
    // Infos
    pdf.setFontSize(11);
    pdf.text(`Employé: ${data.employeeName || data.employee}`, 20, y);
    y += 10;
    pdf.text(`Type: ${data.type}`, 20, y);
    y += 10;
    pdf.text(`Période: ${data.dateDebut || data.dateStart} au ${data.dateFin || data.dateEnd}`, 20, y);
    y += 20;
    
    // Décision
    pdf.setFont('helvetica', 'bold');
    pdf.text('DÉCISION:', 20, y);
    y += 10;
    pdf.setFont('helvetica', 'normal');
    pdf.text(`${data.decision === 'Accordé' ? '[X]' : '[ ]'} Accordé`, 30, y);
    pdf.text(`${data.decision === 'Refusé' ? '[X]' : '[ ]'} Refusé`, 80, y);
    y += 15;
    
    if (data.managerComment) {
        pdf.text('Commentaires:', 20, y);
        y += 7;
        const lines = pdf.splitTextToSize(data.managerComment, 170);
        pdf.text(lines, 20, y);
        y += lines.length * 7;
    }
    
    y += 10;
    pdf.text('Signature du responsable:', 20, y);
    if (data.managerSignature) {
        try {
            pdf.addImage(data.managerSignature, 'PNG', 20, y + 5, 80, 30);
        } catch(e) {}
    }
    pdf.text(`Date: ${data.managerDate}`, 110, y + 20);
    
    return pdf.output('datauristring');
}

function viewLeavePDF(leaveId) {
    const leave = allLeaves.find(l => l.id === leaveId);
    if (!leave || !leave.pdfEmployee) return;
    
    const newWindow = window.open('', '_blank');
    newWindow.document.write(`
        <html><head><title>Demande de congé</title>
        <style>body{margin:0;background:#333;}iframe{width:100%;height:100vh;border:none;}</style>
        </head><body><iframe src="${leave.pdfEmployee}"></iframe></body></html>
    `);
}

// ==========================================
// SECTION CRA
// ==========================================
function loadCRAList() {
    const container = document.getElementById('craListContainer');
    if (!container) return;
    
    const monthFilter = document.getElementById('craMonthFilter')?.value || 'all';
    const employeeFilter = document.getElementById('craEmployeeFilter')?.value || 'all';
    
    let filtered = allCRA.filter(cra => {
        const monthMatch = monthFilter === 'all' || cra.moisIndex === parseInt(monthFilter);
        const empMatch = employeeFilter === 'all' || cra.employeeId === parseInt(employeeFilter);
        return monthMatch && empMatch;
    });
    
    filtered.sort((a, b) => new Date(b.dateCreation) - new Date(a.dateCreation));
    
    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-message">Aucun CRA trouvé</div>';
        return;
    }
    
    container.innerHTML = filtered.map(cra => `
        <div class="leave-item-large" style="border-left-color: #3b82f6;">
            <div class="leave-info">
                <h4>${cra.employeeName}</h4>
                <p><i class="fas fa-calendar"></i> ${cra.mois} ${cra.annee || ''}</p>
                <p><i class="fas fa-clock"></i> ${cra.totalJours} jours travaillés • Soumis le ${formatDate(cra.dateCreation)}</p>
                ${cra.societe ? `<p><i class="fas fa-building"></i> ${cra.societe}</p>` : ''}
            </div>
            <div class="item-actions">
                <button class="btn-icon-small" onclick="viewCRA(${cra.id})" style="background: #3b82f6;">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn-icon-small" onclick="downloadCRA(${cra.id})" style="background: #10b981;">
                    <i class="fas fa-download"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function viewCRA(craId) {
    const cra = allCRA.find(c => c.id === craId);
    if (!cra || !cra.pdfData) return;
    
    const newWindow = window.open('', '_blank');
    newWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>CRA ${cra.employeeName}</title>
            <style>
                body { margin: 0; background: #1a1a1a; }
                .toolbar { background: #24638c; color: white; padding: 15px; display: flex; justify-content: space-between; align-items: center; }
                .btn-download { background: #32dad7; color: #1a1a1a; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-weight: 600; }
                iframe { width: 100%; height: calc(100vh - 60px); border: none; }
            </style>
        </head>
        <body>
            <div class="toolbar">
                <h3>📋 CRA - ${cra.employeeName} | ${cra.mois} ${cra.annee}</h3>
                <button class="btn-download" onclick="download()">📥 Télécharger</button>
            </div>
            <iframe src="${cra.pdfData}"></iframe>
            <script>
                function download() {
                    const link = document.createElement('a');
                    link.href = '${cra.pdfData}';
                    link.download = 'CRA_${cra.employeeName}_${cra.mois}.pdf';
                    link.click();
                }
            </script>
        </body>
        </html>
    `);
}

function downloadCRA(craId) {
    const cra = allCRA.find(c => c.id === craId);
    if (!cra || !cra.pdfData) return;
    
    const link = document.createElement('a');
    link.href = cra.pdfData;
    link.download = `CRA_${cra.employeeName}_${cra.mois}_${cra.annee}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ==========================================
// MESSAGERIE
// ==========================================
function initMessaging() {
    // Déjà initialisé dans loadAllData
}

function loadConversationsList() {
    const container = document.getElementById('conversationsList');
    if (!container) return;
    
    if (conversations.length === 0) {
        container.innerHTML = '<div class="empty-message">Aucune conversation</div>';
        return;
    }
    
    // Trier par dernier message
    conversations.sort((a, b) => {
        const aLast = a.messages[a.messages.length - 1]?.timestamp || 0;
        const bLast = b.messages[b.messages.length - 1]?.timestamp || 0;
        return new Date(bLast) - new Date(aLast);
    });
    
    container.innerHTML = conversations.map(conv => {
        const lastMsg = conv.messages[conv.messages.length - 1];
        const otherParticipant = conv.participants.find(p => p !== user.id);
        const otherName = conv.participantNames.find(n => n !== user.name);
        const unreadCount = conv.messages.filter(m => !m.read && m.senderRole === 'employee').length;
        const initials = otherName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        
        return `
            <div class="conversation-item ${conv.id === currentConversationId ? 'active' : ''}" 
                 onclick="openConversation('${conv.id}', ${otherParticipant}, '${otherName}')">
                <div class="conversation-avatar">${initials}</div>
                <div class="conversation-details">
                    <div class="conversation-name">${otherName}</div>
                    <div class="conversation-preview">${lastMsg ? lastMsg.text : 'Nouvelle conversation'}</div>
                </div>
                <div class="conversation-meta">
                    <span class="conversation-time">${lastMsg ? formatTime(lastMsg.timestamp) : ''}</span>
                    ${unreadCount > 0 ? `<span class="conversation-badge">${unreadCount}</span>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function openConversation(convId, employeeId, employeeName) {
    currentConversationId = convId;
    
    // Marquer comme lu
    const conv = conversations.find(c => c.id === convId);
    if (conv) {
        conv.messages.forEach(m => {
            if (m.senderRole === 'employee') m.read = true;
        });
        localStorage.setItem('conversations', JSON.stringify(conversations));
        updateNotificationBadges();
    }
    
    loadConversationsList(); // Rafraîchir pour enlever le badge
    
    const chatArea = document.getElementById('chatArea');
    chatArea.innerHTML = `
        <div class="chat-header">
            <div class="conversation-avatar" style="width: 40px; height: 40px; font-size: 14px;">
                ${employeeName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
            </div>
            <span>${employeeName}</span>
        </div>
        <div class="chat-messages" id="chatMessages">
            ${loadMessagesHTML(convId)}
        </div>
        <div class="chat-input-area">
            <input type="text" id="messageInput" placeholder="Écrivez un message..." onkeypress="handleEnter(event)">
            <button class="btn-send" onclick="sendMessage('${convId}', ${employeeId})">
                <i class="fas fa-paper-plane"></i>
            </button>
        </div>
    `;
    
    // Scroll vers le bas
    const messagesDiv = document.getElementById('chatMessages');
    if (messagesDiv) messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function loadMessagesHTML(convId) {
    const conv = conversations.find(c => c.id === convId);
    if (!conv || conv.messages.length === 0) {
        return '<div class="empty-message" style="background: transparent;">Pas encore de messages</div>';
    }
    
    return conv.messages.map(msg => `
        <div class="chat-message ${msg.senderRole === 'admin' ? 'admin' : 'employee'}">
            <div>${escapeHtml(msg.text)}</div>
            <div class="chat-message-time">${formatTime(msg.timestamp)}</div>
        </div>
    `).join('');
}

function sendMessage(convId, employeeId) {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text) return;
    
    const message = {
        id: Date.now(),
        senderId: user.id,
        senderName: user.name,
        senderRole: 'admin',
        text: text,
        timestamp: new Date().toISOString(),
        read: false
    };
    
    const conv = conversations.find(c => c.id === convId);
    if (conv) {
        conv.messages.push(message);
        localStorage.setItem('conversations', JSON.stringify(conversations));
        
        // Notification employé
        const empNotifications = JSON.parse(localStorage.getItem(`notifications_${employeeId}`) || '[]');
        empNotifications.push({
            id: Date.now(),
            type: 'message',
            message: `Nouveau message de ${user.name}`,
            timestamp: new Date().toISOString(),
            read: false
        });
        localStorage.setItem(`notifications_${employeeId}`, JSON.stringify(empNotifications));
        
        // Rafraîchir
        document.getElementById('chatMessages').innerHTML = loadMessagesHTML(convId);
        input.value = '';
        
        // Scroll vers le bas
        const messagesDiv = document.getElementById('chatMessages');
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
        
        // Mettre à jour la liste des conversations
        loadConversationsList();
    }
}

function handleEnter(event) {
    if (event.key === 'Enter') {
        const convId = currentConversationId;
        const conv = conversations.find(c => c.id === convId);
        const employeeId = conv?.participants.find(p => p !== user.id);
        if (convId && employeeId) sendMessage(convId, employeeId);
    }
}

function refreshConversations() {
    loadConversationsList();
    const btn = document.querySelector('.conversations-header .btn-icon');
    if (btn) {
        btn.style.transform = 'rotate(360deg)';
        setTimeout(() => btn.style.transform = '', 500);
    }
}

// ==========================================
// UTILITAIRES
// ==========================================
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'À l\'instant';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'info') {
    // Créer notification
    const notif = document.createElement('div');
    notif.className = `notification notification-${type}`;
    notif.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notif);
    
    setTimeout(() => notif.classList.add('show'), 100);
    setTimeout(() => {
        notif.classList.remove('show');
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

function logout() {
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

// ==========================================
// SIGNATURE (pour modal décision)
// ==========================================
function initManagerSignature() {
    const canvas = document.getElementById('managerSignature');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    let isDrawing = false;
    let lastX = 0;
    let lastY = 0;
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    
    function getPos(e) {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.clientX || (e.touches?.[0]?.clientX);
        const clientY = e.clientY || (e.touches?.[0]?.clientY);
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    }
    
    function start(e) {
        isDrawing = true;
        const pos = getPos(e);
        lastX = pos.x;
        lastY = pos.y;
        e.preventDefault();
    }
    
    function draw(e) {
        if (!isDrawing) return;
        e.preventDefault();
        const pos = getPos(e);
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        lastX = pos.x;
        lastY = pos.y;
    }
    
    function stop() {
        isDrawing = false;
    }
    
    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stop);
    canvas.addEventListener('mouseout', stop);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', stop);
}

function clearManagerSignature() {
    const canvas = document.getElementById('managerSignature');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}