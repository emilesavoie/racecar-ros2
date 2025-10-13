// Define some global variables
var rosbridgeServer = null;
var velocityCmdTopic = null;

// Calls added inside the anonymous function are triggered after the page is loaded
// Guard access to optional elements so this script can run on multiple pages
$(document).ready(() => {
    const logElem = document.getElementById("log");
    if (logElem) logElem.value = "Default text\n";
});

// rosbridge / roslibjs function to connect to ROS
function connectROS() {
    // Connect to the rosbridge server running on localhost, on port 9090
    // HINT: The rosbridge server SHOULD be closed when disconnecting from ROS
    rosbridgeServer = new ROSLIB.Ros({ url: "ws://" + rosMasterIp + ":9090" });

    rosbridgeServer.on("connection", () => {
        console.log("Connected to WebSocket server.");

        // Create a topic object to send propulsion commands to the racecar
        velocityCmdTopic = new ROSLIB.Topic(
            { ros: rosbridgeServer, name: "/ctl_ref", messageType: "geometry_msgs/Twist" });
    });

    rosbridgeServer.on(
        "error", (error) => { console.log("Error connecting to WebSocket server: ", error); });

    rosbridgeServer.on("close", () => { console.log("Closed connection to WebSocket server."); });
}

// Create a message that conforms to the `Twist` structure defined in ROS.
var twist = new ROSLIB.Message(
    { linear: { x: 0.0, y: 0.0, z: 2.0 }, angular: { x: 0.0, y: 0.0, z: 0.0 } });

// Add timer callbacks here
setInterval(() => {
    if (velocityCmdTopic != null) {
        // HINT: The `twist` object's values SHOULD be updated BEFORE publishing the message.
        // Publish the message
        velocityCmdTopic.publish(twist);
    }
}, 200);

document.addEventListener('DOMContentLoaded', () => {
    const btnEff = document.getElementById('EffacerButton');
    const btnAv = document.getElementById('AvancerButton');
    const btnAr = document.getElementById('ArreterButton');
    const editor = document.getElementById('editor');
    const btnConnect = document.getElementById('ConnecterButton');
    const ipInput = document.getElementById('ros-ip');

    // Disable control buttons only if they exist (login page won't have them)
    if (btnAr) btnAr.disabled = true;
    if (btnAv) btnAv.disabled = true;

    if (!btnEff || !btnAv || !btnAr) {
        console.warn('Un ou plusieurs boutons du bloc Contrôle sont introuvables. Continuing — this may be the login page.');
        // don't return here: allow Connect handler to be attached on login page
    }

    function appendLine(text) {
        const t = new Date().toLocaleTimeString() + ' — ' + text + '\n';
        if (editor) {
            editor.value += t;
            editor.scrollTop = editor.scrollHeight;
        } else {
            // fallback for pages withoutan editor (login page)
            console.log(t);
        }
    }

    let ros = null;
    let cmdVelTopic = null;

    function isValidIP(ip) {
        const ipv4Pattern =
            /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
        const ipv6Pattern =
            /^(([0-9a-fA-F]{1,4}:){7}([0-9a-fA-F]{1,4}|:))|(([0-9a-fA-F]{1,4}:){1,7}:)|(::([0-9a-fA-F]{1,4}:){0,6}[0-9a-fA-F]{1,4})$/;
        return ipv4Pattern.test(ip) || ipv6Pattern.test(ip);
    }

    function markIpInvalid(inputElem) {
        if (!inputElem) return;
        inputElem.classList.add('invalid-ip');
        inputElem.value = '';
        inputElem.placeholder = 'enter correct format for IP';
    }

    function clearIpInvalid(inputElem) {
        if (!inputElem) return;
        inputElem.classList.remove('invalid-ip');
        inputElem.placeholder = 'ex. 192.168.0.10';
    }

    if (!btnConnect) {
        console.warn('Connect button (#ConnecterButton) not found on this page.');
    } else {
        btnConnect.addEventListener('click', () => {
            const ip = ipInput.value.trim();
            if (!isValidIP(ip)) {
                appendLine('⚠️ Adresse IP invalide : ' + ip);
                markIpInvalid(ipInput);
                return;
            }

            clearIpInvalid(ipInput);

            const rosbridgeURL = 'ws://' + ip + ':9090';
            appendLine('Tentative de connexion à : ' + rosbridgeURL);

            // Reuse the existing connectROS() function: set the global rosMasterIp and call it.
            // connectROS will assign to the global `rosbridgeServer` and `velocityCmdTopic`.
            window.rosMasterIp = ip;
            try {
                connectROS();
            } catch (e) {
                console.error('connectROS() threw an exception:', e);
                appendLine('Erreur lors de l\'appel de connectROS: ' + e);
                return;
            }

            // Create a local reference to cmdVelTopic that the rest of this file uses.
            // It will be set either from the global `velocityCmdTopic` created by connectROS,
            // or we create our own Topic after connection.
            cmdVelTopic = null;

            // Attach additional listeners to the global rosbridgeServer
            if (typeof rosbridgeServer === 'undefined' || rosbridgeServer === null) {
                // If connectROS didn't initialize it synchronously, wait briefly for it to be created.
                // Poll for a short time.
                let tries = 0;
                const poll = setInterval(() => {
                    tries++;
                    if (rosbridgeServer) {
                        clearInterval(poll);
                        setupRosListeners();
                    } else if (tries > 10) {
                        clearInterval(poll);
                        appendLine('Impossible d\'initialiser la connexion rosbridge');
                    }
                }, 100);
            } else {
                setupRosListeners();
            }

            function setupRosListeners() {
                // Ensure we don't add duplicate listeners if called multiple times
                try {
                    rosbridgeServer.on('connection', function () {
                        appendLine('Connecté à rosbridge : ' + rosbridgeURL);
                        if (velocityCmdTopic) {
                            cmdVelTopic = velocityCmdTopic;
                        } else {
                            // fallback: create our own topic object
                            cmdVelTopic = new ROSLIB.Topic({ ros: rosbridgeServer, name: '/prop_cmd', messageType: 'geometry_msgs/msg/Twist' });
                        }

                        if (btnAv) btnAv.disabled = false;
                        if (btnAr) btnAr.disabled = false;

                        // On successful connection, redirect to the dashboard and pass username/ip
                        try {
                            const userElem = document.getElementById('username');
                            const username = userElem ? userElem.value.trim() : '';
                            const redirectUrl = 'dashboard.html?username=' + encodeURIComponent(username) + '&ip=' + encodeURIComponent(ip);
                            // small delay so the log message is visible in console before navigation
                            setTimeout(() => { window.location.href = redirectUrl; }, 200);
                        } catch (e) {
                            console.error('Redirect to dashboard failed:', e);
                        }
                    });

                    rosbridgeServer.on('error', function (error) {
                        appendLine('Erreur rosbridge : ' + error);
                    });

                    rosbridgeServer.on('close', function () {
                        appendLine('Connexion fermée');
                        if (btnAv) btnAv.disabled = true;
                        if (btnAr) btnAr.disabled = true;
                    });
                } catch (e) {
                    console.error('Failed to attach rosbridgeServer listeners:', e);
                }
            }
        });
    }

    // Live validation: clear invalid styling when the user corrects the IP
    if (ipInput) {
        ipInput.addEventListener('input', () => {
            const val = ipInput.value.trim();
            if (isValidIP(val)) {
                clearIpInvalid(ipInput);
            }
        });

        ipInput.addEventListener('blur', () => {
            const val = ipInput.value.trim();
            if (val && !isValidIP(val)) {
                markIpInvalid(ipInput);
            }
        });
    }

    btnEff.addEventListener('click', () => {
        editor.value = '';
        appendLine('Effacé');
    });

    let avanceInterval = true;

    btnAv.addEventListener('click', () => {
        appendLine('Demande: Avancez');
        console.log('Avancez cliqué');

        const twist = new ROSLIB.Message({
            linear: { x: 1.0, y: 0.0, z: 0.0 },
            angular: { x: 0.0, y: 0.0, z: 0.0 }
        });

        while (avanceInterval) {
            cmdVelTopic.publish(twist);
        }
    });

    btnAr.addEventListener('click', () => {
        appendLine('Demande: Arrêtez');
        console.log('Arrêtez cliqué');

        avanceInterval = false;
        const twist = new ROSLIB.Message({
            linear: { x: 0.0, y: 0.0, z: 0.0 },
            angular: { x: 0.0, y: 0.0, z: 0.0 }
        });

        cmdVelTopic.publish(twist);
    });
});
