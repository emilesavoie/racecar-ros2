// Define some global variables
var rosbridgeServer = null;
var velocityCmdTopic = null;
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

// Calls added inside the anynonymous function are triggered after the page is loaded
$(document).ready(() => {document.getElementById("log").value = "Default text\n"
  $('[data-dir="Left"]').on('click', () => { connectROS(); console});
      $('.dpad button').on('mousedown touchstart', function() {
        const dir = $(this).data('dir');
        dpad_input(dir);
    });
    // Optionally, stop on release
    $('.dpad button').on('mouseup touchend', function() {
        dpad_input("Stop");
    });
});

// rosbridge / roslibjs function to connect to ROS
function connectROS()
{
    // Connect to the rosbridge server running on localhost, on port 9090
    // HINT: The rosbridge server SHOULD be closed when disconnecting from ROS
    rosbridgeServer = new ROSLIB.Ros({url : "ws://localhost:9090"});

    rosbridgeServer.on("connection", () => {
        console.log("Connected to WebSocket server.");

        // Create a topic object to send propulsion commands to the racecar
        velocityCmdTopic = new ROSLIB.Topic(
            {ros : rosbridgeServer, name : "/racecar/cmd_vel", messageType : "geometry_msgs/Twist"});
    });

    rosbridgeServer.on(
        "error", (error) => { console.log("Error connecting to WebSocket server: ", error);
          rosbridgeServer = null; velocityCmdTopic = null;
         });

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

function dpad_input(dir) {
    const cmd = dpadMap[dir] || dpadMap["Stop"];
    twist.linear = {...cmd.linear};
    twist.angular = {...cmd.angular};
}

