// ==========================================
// DATA SERVICE - Gestion directe de data.json
// ==========================================

class DataService {
    constructor() {
        this.data = null;
        this.cheminData = './data.json';
    }

    // ==========================================
    // CHARGEMENT DES DONNÉES
    // ==========================================
    async chargerDonnees() {
        try {
            const response = await fetch(this.cheminData + '?t=' + Date.now());
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            this.data = await response.json();
            return this.data;
        } catch (error) {
            console.error("Erreur chargement données:", error);
            throw error;
        }
    }

    // ==========================================
    // MODIFICATION EMPLOYÉ - Sauvegarde directe dans data.json
    // ==========================================
    async modifierEmploye(employeeId, champsModifies) {
        const employe = this.data.employees.find(e => e.id === employeeId);
        if (!employe) throw new Error("Employé non trouvé");

        // Appliquer les modifications
        Object.keys(champsModifies).forEach(champ => {
            employe[champ] = champsModifies[champ];
        });

        // Ajouter métadonnées de modification
        employe._modifieLe = new Date().toISOString();

        // Sauvegarder dans data.json
        await this.sauvegarderData();

        return employe;
    }

    // ==========================================
    // AJOUTER UN EMPLOYÉ
    // ==========================================
    async ajouterEmploye(donneesEmploye) {
        const nouvelId = this.genererNouvelId();
        const nouvelEmploye = {
            id: nouvelId,
            ...donneesEmploye,
            _creeLe: new Date().toISOString()
        };

        this.data.employees.push(nouvelEmploye);
        await this.sauvegarderData();

        return nouvelEmploye;
    }

    // ==========================================
    // SUPPRIMER UN EMPLOYÉ
    // ==========================================
    async supprimerEmploye(employeeId) {
        const index = this.data.employees.findIndex(e => e.id === employeeId);
        if (index === -1) throw new Error("Employé non trouvé");

        this.data.employees.splice(index, 1);
        await this.sauvegarderData();

        return true;
    }

    // ==========================================
    // AJOUTER UN CONGÉ
    // ==========================================
    async ajouterConge(employeeId, donneesConge) {
        const nouvelId = this.genererNouvelId('conge');
        const conge = {
            id: nouvelId,
            employeeId: employeeId,
            ...donneesConge,
            _ajouteLe: new Date().toISOString()
        };

        this.data.leaves.push(conge);
        await this.sauvegarderData();

        return conge;
    }

    // ==========================================
    // AJOUTER UNE FICHE DE PAIE
    // ==========================================
    async ajouterFicheDePaie(employeeId, donneesPayroll, fichier) {
        const nouvelId = this.genererNouvelId('payroll');
        const payroll = {
            id: nouvelId,
            employeeId: employeeId,
            fichier: fichier,
            ...donneesPayroll,
            _ajouteLe: new Date().toISOString()
        };

        this.data.payrolls.push(payroll);
        await this.sauvegarderData();

        return payroll;
    }

    // ==========================================
    // SAUVEGARDE DIRECTE DANS DATA.JSON
    // ==========================================
    async sauvegarderData() {
        try {
            // Méthode 1: Téléchargement automatique du fichier JSON modifié
            const dataStr = JSON.stringify(this.data, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            
            // Créer un lien de téléchargement
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'data.json';
            
            // Déclencher le téléchargement
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            // Sauvegarder aussi dans localStorage comme backup
            localStorage.setItem('rh_data_backup', dataStr);

            console.log("✅ data.json téléchargé avec les modifications");
            
            // Événement pour notifier les autres composants
            window.dispatchEvent(new CustomEvent('dataUpdated', {
                detail: { data: this.data }
            }));

        } catch (error) {
            console.error("❌ Erreur sauvegarde:", error);
            throw error;
        }
    }

    // ==========================================
    // IMPORTER UN NOUVEAU DATA.JSON
    // ==========================================
    async importerData(jsonString) {
        try {
            this.data = JSON.parse(jsonString);
            localStorage.setItem('rh_data_backup', jsonString);
            return true;
        } catch (error) {
            console.error("Erreur import:", error);
            return false;
        }
    }

    // ==========================================
    // UTILITAIRES
    // ==========================================
    genererNouvelId(prefix = '') {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 1000);
        return parseInt(`${prefix}${timestamp}${random}`);
    }

    getEmploye(employeeId) {
        return this.data.employees.find(e => e.id === employeeId);
    }

    getStatistiques() {
        return {
            totalEmployes: this.data.employees.length,
            totalConges: this.data.leaves.length,
            totalCRA: this.data.cra.length,
            totalPayrolls: this.data.payrolls.length
        };
    }
}

// Instance globale
const dataService = new DataService();