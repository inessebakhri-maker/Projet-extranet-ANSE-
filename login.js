document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const errorBox = document.getElementById("errorMessage");
    const inputBoxes = document.querySelectorAll('.input-box');

    // Réinitialiser les erreurs
    errorBox.classList.remove('show');
    inputBoxes.forEach(box => box.classList.remove('error'));

    fetch("./log.json")
        .then(res => {
            if (!res.ok) {
                throw new Error("Erreur lors du chargement du fichier log.json");
            }
            return res.json();
        })
        .then(data => {
            const user = data.users.find(u => u.email === email && u.password === password);

            if (!user) {
                // Afficher l'erreur esthétique
                showError();
                return;
            }

            // Stockage session
            localStorage.setItem("user", JSON.stringify(user));

            // Redirection selon rôle
            if (user.role === "admin") {
                window.location.href = "adminRH.html";
            } else if (user.role === "employee") {
                window.location.href = "employee.html";
            } else {
                showErrorMessage("Rôle d'utilisateur non reconnu");
            }
        })
        .catch(error => {
            console.error("Erreur:", error);
            showErrorMessage("Erreur de connexion au serveur");
        });
});

function showError() {
    const errorBox = document.getElementById('errorMessage');
    const inputBoxes = document.querySelectorAll('.input-box');
    
    // Afficher le message d'erreur
    errorBox.classList.add('show');
    
    // Ajouter l'effet d'erreur sur les champs
    inputBoxes.forEach(box => {
        if (box.querySelector('input')) {
            box.classList.add('error');
        }
    });

    // Retirer l'effet d'erreur après 3 secondes
    setTimeout(() => {
        inputBoxes.forEach(box => box.classList.remove('error'));
    }, 3000);
}

function showErrorMessage(message) {
    const errorBox = document.getElementById('errorMessage');
    const errorText = errorBox.querySelector('span');
    
    errorText.textContent = message;
    errorBox.classList.add('show');
    
    setTimeout(() => {
        errorBox.classList.remove('show');
    }, 5000);
}

// Cacher l'erreur quand l'utilisateur commence à taper
document.getElementById('email').addEventListener('input', hideError);
document.getElementById('password').addEventListener('input', hideError);

function hideError() {
    const errorBox = document.getElementById('errorMessage');
    const inputBoxes = document.querySelectorAll('.input-box');
    
    errorBox.classList.remove('show');
    inputBoxes.forEach(box => box.classList.remove('error'));
}
// Après la connexion réussie, stocker toutes les données utilisateurs
if (user) {
    localStorage.setItem("user", JSON.stringify(user));
    
    // Charger et stocker toutes les données utilisateurs pour permettre les modifications
    fetch("./log.json")
        .then(res => res.json())
        .then(data => {
            localStorage.setItem("users_data", JSON.stringify(data.users));
        })
        .catch(err => console.error("Erreur chargement users_data:", err));
    
    // Redirection...
}