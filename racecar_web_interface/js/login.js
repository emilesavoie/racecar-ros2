document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const errorMessage = document.getElementById('error-message');
    const ipInput = document.getElementById('ip-address');
    const usernameInput = document.getElementById('username');

    function isValidIPAddress(ip) {
        const regex = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return regex.test(ip);
    }

    loginForm.addEventListener('submit', function(event) {
        event.preventDefault();

        const ipAddress = ipInput.value.trim();
        const username = usernameInput.value.trim();

        if (!isValidIPAddress(ipAddress)) {
            errorMessage.textContent = "Invalid IP address";
            return;
        }

        errorMessage.textContent = "Connecting to your racecar...";
        // Try to connect to ROS bridge
        const rosbridgeUrl = `ws://${ipAddress}:9090`;
        let rosTest = new window.ROSLIB.Ros({ url: rosbridgeUrl });
        let connectionTimeout = setTimeout(() => {
            rosTest.close();
            errorMessage.textContent = "Woooopsies! Could not connect to your racecar at that IP.";
        }, 3000);

        rosTest.on('connection', () => {
            clearTimeout(connectionTimeout);
            rosTest.close();
            // Store username and IP in sessionStorage
            sessionStorage.setItem('rosUsername', username);
            sessionStorage.setItem('rosIpAddress', ipAddress);
            errorMessage.textContent = "Connected! Redirecting...";
            setTimeout(() => {
                window.connectROS(ipAddress);
            }, 500);
        });

        rosTest.on('error', () => {
            clearTimeout(connectionTimeout);
            rosTest.close();
            errorMessage.textContent = "Woooopsies! Could not connect to your racecar at that IP.";
        });
    });
});