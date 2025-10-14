window.connectROS = connectROS;

// Define some global variables
let ros = null;
var rosbridgeServer = null;
var velocityCmdTopic = null;
isEStopActive = false;

const dpadMap = {
    "Forward":         {linear: {x:  1, y: 0, z: 0}, angular: {x: 0, y: 0, z:  0}},
    "Forward-Right":   {linear: {x:  1, y: 0, z: 0}, angular: {x: 0, y: 0, z: -1}},
    "Forward-Left":    {linear: {x:  1, y: 0, z: 0}, angular: {x: 0, y: 0, z:  1}},
    "Right":           {linear: {x:  0, y: 0, z: 0}, angular: {x: 0, y: 0, z: -1}},
    "Left":            {linear: {x:  0, y: 0, z: 0}, angular: {x: 0, y: 0, z:  1}},
    "Backward":        {linear: {x: -1, y: 0, z: 0}, angular: {x: 0, y: 0, z:  0}},
    "Backward-Right":  {linear: {x: -1, y: 0, z: 0}, angular: {x: 0, y: 0, z: 1}},
    "Backward-Left":   {linear: {x: -1, y: 0, z: 0}, angular: {x: 0, y: 0, z: -1}},
    "Stop":            {linear: {x:  0, y: 0, z: 0}, angular: {x: 0, y: 0, z:  0}}
};

function dpad_input(dir) {
    if (isEStopActive) {
        return;
    }
    
    const cmd = dpadMap[dir] || dpadMap["Stop"];
    twist.linear = {...cmd.linear};
    twist.angular = {...cmd.angular};
}

// Calls added inside the anynonymous function are triggered after the page is loaded
//$(document).ready(() => {document.getElementById("log").value = "Default text\n"
  //$('[data-dir="Forward"]').on('click', () => { connectROS(); console});
    $('.dpad button').on('mousedown touchstart', function() {
        const dir = $(this).data('dir');
        dpad_input(dir);
    });
    // Optionally, stop on release
    $('.dpad button').on('mouseup touchend', function() {
        dpad_input("Stop");
    });

    // Ajout du gestionnaire d'événement pour le bouton ESTOP
    $('.estopButton').on('click', function() {
        isEStopActive = !isEStopActive;

        if (isEStopActive) {
            $(this).addClass('active'); 
            $(this).removeClass('inactive'); 
            //$('#log').val($('#log').val() + ' ESTOP activé, robot arrêté.\n');
            $('.dpad').addClass('disabled');
            
            // Envoie la commande d'arrêt du robot
            const stopTwist = new ROSLIB.Message({
                linear: { x: 0.0, y: 0.0, z: 0.0 },
                angular: { x: 0.0, y: 0.0, z: 0.0 }
            });
            if (velocityCmdTopic) {
                velocityCmdTopic.publish(stopTwist); // Arrêter immédiatement
            }
        } else {
            $(this).addClass('inactive'); 
            $(this).removeClass('active'); 
            //$('#log').val($('#log').val() + 'ESTOP désactivé, robot prêt à reprendre.\n');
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
//});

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

function connectROS(ipAddress, onSuccess, onError) {
    const rosbridgeUrl = `ws://${ipAddress}:9090`;

    // 🔁 Fermer l'ancienne connexion si elle existe
    if (ros) {
        try {
            ros.close();
        } catch (e) {
            console.warn("Erreur en fermant l'ancienne connexion ROS :", e);
        }
        ros = null;
    }

    ros = new ROSLIB.Ros({ url: rosbridgeUrl });

    const connectionTimeout = setTimeout(() => {
        ros.close();
        if (onError) {
            onError("Connection failed: Timeout while trying to connect.");
        }
    }, 3000);

    ros.on("connection", () => {
        clearTimeout(connectionTimeout);
        console.log("Connecté à rosbridge :", rosbridgeUrl);

        velocityCmdTopic = new ROSLIB.Topic({
            ros: ros,
            name: "/ctl_ref",
            messageType: "geometry_msgs/Twist"
        });

        // Stocker pour une éventuelle déconnexion plus tard
        rosbridgeServer = ros;

        if (onSuccess) {
            onSuccess();
        }
    });

    ros.on("error", (error) => {
        clearTimeout(connectionTimeout);
        console.error("Erreur de connexion ROS :", error);

        if (onError) {
            onError("Connection failed");
        }
    });
}
// Create a message that conforms to the `Twist` structure defined in ROS.
var twist = new ROSLIB.Message(
    {linear : {x : 0.0, y : 0.0, z : 2.0}, angular : {x : 0.0, y : 0.0, z : 0.0}});

// Add timer callbacks here
setInterval(() => {
    if (velocityCmdTopic != null) {
        // HINT: The `twist` object's values SHOULD be updated BEFORE publishing the message.
        // Publish the message
        velocityCmdTopic.publish(twist);
    }
}, 200);

document.addEventListener('DOMContentLoaded', () => {
    const btnDisconnect = document.querySelector('.DisconnectBtn');

    if (btnDisconnect) {
        btnDisconnect.addEventListener('click', () => {
            if (rosbridgeServer) {
                rosbridgeServer.close();
                rosbridgeServer = null;
            }

            velocityCmdTopic = null;
            isEStopActive = false;
            $('.estopButton').removeClass('active').addClass('inactive');
            $('.dpad').removeClass('disabled');

            window.location.href = 'login.html';
        });
    }
});

//});