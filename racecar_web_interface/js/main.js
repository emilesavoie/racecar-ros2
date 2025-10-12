function isValidIP(ip) {
  const regex = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return regex.test(ip);
}

// Define some global variables
var rosbridgeServer = null;
var velocityCmdTopic = null;
 
// Calls added inside the anynonymous function are triggered after the page is loaded
$(document).ready(() => {document.getElementById("log").value = "Default text\n"});
 
// rosbridge / roslibjs function to connect to ROS
function connectROS()
{
    // Connect to the rosbridge server running on localhost, on port 9090
    // HINT: The rosbridge server SHOULD be closed when disconnecting from ROS
    rosbridgeServer = new ROSLIB.Ros({url : "ws://" + rosMasterIp + ":9090"});
 
    rosbridgeServer.on("connection", () => {
        console.log("Connected to WebSocket server.");
 
        // Create a topic object to send propulsion commands to the racecar
        velocityCmdTopic = new ROSLIB.Topic(
            {ros : rosbridgeServer, name : "/prop_cmd", messageType : "geometry_msgs/Twist"});
    });
 
    rosbridgeServer.on(
        "error", (error) => { console.log("Error connecting to WebSocket server: ", error); });
 
    rosbridgeServer.on("close", () => { console.log("Closed connection to WebSocket server."); });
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
  const btnEff = document.getElementById('EffacerButton');
  const btnAv = document.getElementById('AvancerButton');
  const btnAr = document.getElementById('ArreterButton');
  const editor = document.getElementById('editor');
  const btnConnect = document.getElementById('ConnecterButton');
  const ipInput = document.getElementById('ros-ip');
 
  btnAr.disabled = true;
  btnAv.disabled = true;
 
  if (!btnEff || !btnAv || !btnAr) {
    console.warn('Un ou plusieurs boutons du bloc Contrôle sont introuvables.');
    return;
  }
 
    function appendLine(text) {
        const t = new Date().toLocaleTimeString() + ' — ' + text + '\n';
        editor.value += t;
        editor.scrollTop = editor.scrollHeight;
    }
 
    let ros = null;
    let cmdVelTopic = null;

    document.getElementById('login-form').addEventListener('submit', function(event) {
    event.preventDefault();
    //btnConnect.addEventListener('click', () => {
    //validation adresseIP
    const ip = ipInput.value;

    if (!isValidIP(ip)) {
      errorMessage.textContent = "L'adresse IP saisie n'est pas valide.";
      return; 
    } else {
      errorMessage.textContent = "";  
    }

    const rosbridgeURL = 'ws://' + ipInput.value + ':9090';
 
    ros = new ROSLIB.Ros({ url: rosbridgeURL });
 
 
      cmdVelTopic = new ROSLIB.Topic({
        ros: ros,
        name: '/prop_cmd',
        messageType: 'geometry_msgs/msg/Twist'
      });
 
    ros.on('connection', function() {
      appendLine('Connecté à rosbridge : ' + rosbridgeURL);
      btnAv.disabled = false;
      btnAr.disabled = false;
    });
 
    ros.on('error', function(error) {
      appendLine('Erreur rosbridge : ' + error);
    });
 
    ros.on('close', function() {
      appendLine('Connexion fermée');
      btnAv.disabled = true;
      btnAr.disabled = true;
    });
    });
 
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
 
    while (avanceInterval){
 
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
 