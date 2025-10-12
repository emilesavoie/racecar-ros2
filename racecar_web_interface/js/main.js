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

  // ✅ Function to validate both IPv4 and IPv6
  function isValidIP(ip) {
      const ipv4Pattern =
          /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
      const ipv6Pattern =
          /^(([0-9a-fA-F]{1,4}:){7}([0-9a-fA-F]{1,4}|:))|(([0-9a-fA-F]{1,4}:){1,7}:)|(::([0-9a-fA-F]{1,4}:){0,6}[0-9a-fA-F]{1,4})$/;
      return ipv4Pattern.test(ip) || ipv6Pattern.test(ip);
  }

  btnConnect.addEventListener('click', () => {
      const ip = ipInput.value.trim();
      if (!isValidIP(ip)) {
          appendLine('⚠️ Adresse IP invalide : ' + ip);
          alert("Format d'adresse IP invalide. Veuillez entrer une adresse IPv4 ou IPv6 valide.");
          return;
      }

      const rosbridgeURL = 'ws://' + ip + ':9090';
      appendLine('Tentative de connexion à : ' + rosbridgeURL);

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
