document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const errorMessage = document.getElementById('error-message');
    const ipInput = document.getElementById('ip-address');

    function isValidIPAddress(ip) {
        const regex = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return regex.test(ip);
    }

    loginForm.addEventListener('submit', function(event) {
        event.preventDefault();  

        const ipAddress = ipInput.value.trim(); 

        if (!isValidIPAddress(ipAddress)) {
            errorMessage.textContent = 'L\'adresse IP n\'est pas valide. Format (xxx.xxx.xxx.xxx).';
            return;
        }

        errorMessage.textContent = ''; 
        console.log('Connexion réussie avec l\'IP ' + ipAddress);

        connectROS(ipAddress);  

        // Redirection vers une nouvelle page
        window.location.href = 'dashboard.html'; // remplace par ton fichier réel
    });
});