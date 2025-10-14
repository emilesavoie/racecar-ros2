let ros = null;
var rosbridgeServer = null;
var velocityCmdTopic = null;
var velocityTimer = null;
isEStopActive = false;

const dpadMap = {
    "Forward": { linear: { x: 4.5, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 0 } },
    "Forward-Right": { linear: { x: 4.5, y: 0, z: 1 }, angular: { x: 0, y: 0, z: -1 } },
    "Forward-Left": { linear: { x: 4.5, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 1 } },
    "Backward": { linear: { x: -4.5, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 0 } },
    "Backward-Right": { linear: { x: -4.5, y: 0, z: 1 }, angular: { x: 0, y: 0, z: -1 } },
    "Backward-Left": { linear: { x: -4.5, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 1 } },
    "Stop": { linear: { x: 0, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 0 } }
};

function dpad_input(dir) {
    if (isEStopActive) {
        return;
    }

    const cmd = dpadMap[dir] || dpadMap["Stop"];
    twist.linear = { ...cmd.linear };
    twist.angular = { ...cmd.angular };

    if (velocityCmdTopic) {
        velocityCmdTopic.publish(twist);
        console.log("Published velocity command:", dir, twist);
    } else {
        console.warn("velocityCmdTopic not available, cannot publish");
    }
}

$(document).ready(() => {
    console.log("Page loaded, current URL:", window.location.href);
    console.log("velocityCmdTopic is:", velocityCmdTopic);
    console.log("rosbridgeServer is:", rosbridgeServer);

    if (window.location.pathname.includes('dashboard.html')) {
        const storedIp = sessionStorage.getItem('rosIpAddress');
        const storedUsername = sessionStorage.getItem('rosUsername');
        console.log("Looking for stored IP address:", storedIp);
        console.log("Looking for stored username:", storedUsername);

        const usernameSpan = document.getElementById('dashboard-username');
        if (usernameSpan && storedUsername) {
            usernameSpan.textContent = storedUsername;
        }
        const ipSpan = document.getElementById('dashboard-ip');
        if (ipSpan && storedIp) {
            ipSpan.textContent = storedIp;
        }

        const cameraImg = document.getElementById('camera-feed');
        if (cameraImg && storedIp) {
            cameraImg.src = `http://${storedIp}:8080/stream?topic=/racecar/camera`;
        }

        if (storedIp) {
            console.log("Found stored IP, establishing connection...");
            establishRosConnection(storedIp);
        } else {
            console.warn("No stored IP found, redirecting to login");
            window.location.href = 'login.html';
        }
    }

    const logElement = document.getElementById("log");
    if (logElement) {
        logElement.value = "Default text\n";
    }
    $('.dpad button').on('mousedown touchstart', function () {
        const dir = $(this).data('dir');
        dpad_input(dir);
    });
    $('.dpad button').on('mouseup touchend', function () {
        dpad_input("Stop");
    });

    $('.estopButton').on('click', function () {
        isEStopActive = !isEStopActive;

        if (isEStopActive) {
            $(this).addClass('active');
            $(this).removeClass('inactive');
            $('.dpad').addClass('disabled');

            const stopTwist = new ROSLIB.Message({
                linear: { x: 0.0, y: 0.0, z: 0.0 },
                angular: { x: 0.0, y: 0.0, z: 0.0 }
            });
            if (velocityCmdTopic) {
                velocityCmdTopic.publish(stopTwist); 
            }
        } else {
            $(this).addClass('inactive');
            $(this).removeClass('active');
            $('.dpad').removeClass('disabled');

            const resumeTwist = new ROSLIB.Message({
                linear: { x: 0.0, y: 0.0, z: 0.0 },
                angular: { x: 0.0, y: 0.0, z: 0.0 }
            });
            if (velocityCmdTopic) {
                velocityCmdTopic.publish(resumeTwist);
            }
        }
    });
});

function updateConnectionState(isConnected) {
    const stateEl = document.getElementById("connectionState");

    if (!stateEl) return;

    if (isConnected) {
        stateEl.textContent = "Connected";
        stateEl.classList.remove("disconnected");
        stateEl.classList.add("connected");
    } else {
        stateEl.textContent = "Disconnected";
        stateEl.classList.remove("connected");
        stateEl.classList.add("disconnected");
    }
}

function publishStopCommand() {
    try {
        const stopCmd = dpadMap["Stop"] || { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } };
        const stopMsg = new ROSLIB.Message({ linear: stopCmd.linear, angular: stopCmd.angular });
        if (velocityCmdTopic) {
            velocityCmdTopic.publish(stopMsg);
            console.log('Published Stop command due to connection change:', stopMsg);
        } else {
            console.warn('Cannot publish Stop: velocityCmdTopic is not available');
        }
    } catch (e) {
        console.error('Failed to publish Stop command:', e);
    }
}

function connectROS(ipAddress) {
    console.log("connectROS called with IP:", ipAddress);

    sessionStorage.setItem('rosIpAddress', ipAddress);

    window.location.href = 'dashboard.html';
}

window.connectROS = connectROS;

function establishRosConnection(ipAddress) {
    console.log("Establishing ROS connection to:", ipAddress);
    const rosbridgeUrl = `ws://${ipAddress}:9090`;

    if (ros) {
        try {
            ros.close();
        } catch (e) {
            console.warn("Erreur en fermant l'ancienne connexion ROS :", e);
        }
        ros = null;
    }

    ros = new ROSLIB.Ros({ url: rosbridgeUrl });

    let connectionTimeout = setTimeout(() => {
        alert("Impossible de se connecter au serveur ROS");
        ros.close();
        updateConnectionState(false);
    }, 5000);

    ros.on("connection", () => {
        clearTimeout(connectionTimeout);
        console.log("Connecté à rosbridge :", rosbridgeUrl);
        updateConnectionState(true);

        velocityCmdTopic = new ROSLIB.Topic({
            ros: ros,
            name: "/ctl_ref",
            messageType: "geometry_msgs/msg/Twist"
        });

        console.log("Created velocity command topic:", velocityCmdTopic);

        const testTwist = new ROSLIB.Message({
            linear: { x: 0.0, y: 0.0, z: 0.0 },
            angular: { x: 0.0, y: 0.0, z: 0.0 }
        });
        velocityCmdTopic.publish(testTwist);
        console.log("Test message published successfully");

        velocityTimer = setInterval(() => {
            if (velocityCmdTopic && !isEStopActive) {
                velocityCmdTopic.publish(twist);
                if (twist.linear.x !== 0 || twist.angular.z !== 0) {
                    console.log("Timer published velocity:", twist);
                }
            }
        }, 100); // 100ms = 10 Hz

        rosbridgeServer = ros;
    });

    ros.on("error", (error) => {
        clearTimeout(connectionTimeout);
        console.error("ROS connection error:", error);
        publishStopCommand();
        alert("Erreur lors de la connexion au serveur ROS.");
        updateConnectionState(false);
    });

    ros.on("close", () => {
        console.log("ROS connection closed");
        updateConnectionState(false);
        if (velocityTimer) {
            clearInterval(velocityTimer);
            velocityTimer = null;
        }
        publishStopCommand();
        velocityCmdTopic = null;
    });
}
var twist = new ROSLIB.Message(
    { linear: { x: 0.0, y: 0.0, z: 0.0 }, angular: { x: 0.0, y: 0.0, z: 0.0 } });

document.addEventListener('DOMContentLoaded', () => {

    const btnDisconnect = document.querySelector('.DisconnectBtn');

    btnDisconnect.addEventListener('click', () => {
        if (velocityTimer) {
            clearInterval(velocityTimer);
            velocityTimer = null;
        }

        publishStopCommand();

        if (rosbridgeServer) {
            try {
                rosbridgeServer.close();
            } catch (e) {
                console.warn('Error while closing rosbridgeServer:', e);
            }
            rosbridgeServer = null;
            velocityCmdTopic = null;
        }

        sessionStorage.removeItem('rosIpAddress');

        isEStopActive = false;
        $('.estopButton').removeClass('active').addClass('inactive');
        $('.dpad').removeClass('disabled');

        window.location.href = 'login.html';
    });


    function appendLine(text) {
        const t = new Date().toLocaleTimeString() + ' — ' + text + '\n';
        editor.value += t;
        editor.scrollTop = editor.scrollHeight;
    }

});