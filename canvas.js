var canvas = document.querySelector('canvas');

canvas.width =  window.innerWidth;
canvas.height = window.innerHeight;

var c = canvas.getContext('2d');

var mouse = {
    x:undefined,
    y:undefined
}

var colorArray= 
[
    '#ffaa33',
    '#99ffaa',
    '#00ff00',
    '#4411aa',
    '#ff1100'
];

function randomIntFromRange(min,max)
{
    return Math.floor(Math.random()*(max-min+1)+min);
}

window.addEventListener('mousemove', function(event)
{
    mouse.x = event.x;
    mouse.y = event.y;
})

window.addEventListener('resize', function(event)
{
    canvas.width =  window.innerWidth;
    canvas.height = window.innerHeight;
    init();
})



canvas.addEventListener('click', function(event) {

    Target.newPoint(event.x,event.y)

 }, false);

Yaw = 0;
Pitch = 0;
Roll = 0;

PID = function()
{
    this.kP = 0;
    this.kD = 0;
    this.kI = 0;
    this.cumData = 0;
    this.maxOutput = 0;
    this.minOutput = 0;
    this.isFuzzy = false; 
    this.lastErr;
    this.pNodes = []
    this.dNodes = []
    this.iNodes = []
    this.averageElapsedTime;
    this.cal = function(err,elapsedTime)
    {
        output=NaN;
        if(this.lastErr)
        {
            deltaErr = err - this.lastErr;
            if(this.averageElapsedTime) elapsedTime = elapsedTime / this.averageElapsedTime
            if(this.isFuzzy)
            {
                kP = fuzzy(err,this.pNodes)
                kD = fuzzy(deltaErr,this.dNodes)
                kI = fuzzy(this.cumData,this.iNodes)
                output = this.calcP(err,kP) + this.calcI(err,kD,elapsedTime) + this.calcD(err,kI,elapsedTime)
            }
            else
            {
                output = this.calcP(err,this.kP) + this.calcI(deltaErr,this.kD,elapsedTime) + this.calcD(err,this.kI,elapsedTime)
            }
            if(output > this.maxOutput) output = this.maxOutput
            if(output < this.minOutput) output = this.minOutput
        }
        this.lastErr = err;
        return output;
    }
    this.calcP = function(err,kp)
    {
        return err*kp
    }
    this.calcD = function(deltaErr,kd,elapsedTime)
    {
        return deltaErr/elapsedTime*kd
    }
    this.calcI = function(err,ki,elapsedTime)
    {
        this.cumData += err*elapsedTime*ki
        return this.cumData
    }
}

function point(){ 
    this.distance=200
    this.angle=0
    this.lastAngle=0
    this.calPos = function()
    {   
        if(this.distance < 0.1)
        {
            return [canvas.width/2,canvas.height/2]
        }
        else
        {
            x = canvas.width/2 + this.distance*Math.sin((this.angle)/180*Math.PI)
            y = canvas.height/2 - this.distance*Math.cos((this.angle)/180*Math.PI)
            return [x,y]
        }
    }
    this.newPoint = function(x,y)
    {
        deltaX = x - canvas.width/2;
        deltaY = y - canvas.height/2;
    
        distance = Math.sqrt( deltaX**2 + deltaY**2)
    
    
        angle = Math.atan(deltaY/deltaX)/Math.PI*180 + 90
        if(Math.sign(deltaX)<0 ) angle += 180;
    
        this.distance = distance;
        this.angle = angle; 
        return this.angle;
    }
    return this;
}
Target = new point();

function init()
{

}
accRoll  = 0
accYaw   = 0
accPitch = 0
errRoll  = 0;
errPitch = 0;
errYaw   = 0;

yawPid = new PID();
yawPid.kP = 20;
yawPid.kD = 0.1;
yawPid.kI = 0;
yawPid.averageElapsedTime = 17;
yawPid.maxOutput = 5;
yawPid.minOutput = -5;

pitchPid = new PID();
pitchPid.kP = 10;
pitchPid.kD = 0.1;
pitchPid.kI = 1;
pitchPid.averageElapsedTime = 17;
pitchPid.maxOutput = 5;
pitchPid.minOutput = -5;

rollPid = new PID();
rollPid.kP = 5;
rollPid.kD = 0.1;
rollPid.kI = 1;
rollPid.averageElapsedTime = 17;
rollPid.maxOutput = 2;
rollPid.minOutput = -2;

statusColor = "#FF0000"

lastDate = undefined;

function animate()
{
    requestAnimationFrame(animate)
    c.fillStyle = "rgba(255,255,255,1)";
    c.fillRect(0,0,innerWidth,innerHeight);

    startTime = new Date(); 
    targetPoint = Target.calPos()

    paint (targetPoint[0] , targetPoint[1] , "#000000" ,10,10)

    targetPoint[0] = Math.round((targetPoint[0]-canvas.width/2)/ (canvas.width/2)*100)/100 
    targetPoint[1] = Math.round(-(targetPoint[1]-canvas.height/2) / (canvas.height/2)*100)/100  
    


    if(lastDate != undefined)
    {   
        elapsedTime = startTime - lastDate;

        // Yaw PİD
        errYaw = targetPoint[0]
        accYaw = yawPid.cal(errYaw , elapsedTime)
        if(!accYaw) accYaw = 0;
    
        // Roll PİD
        errDistance = Math.round( Math.sqrt( targetPoint[0]**2 + targetPoint[1]**2 )/Math.sqrt(2) *1000)/1000
        if(errDistance>0.1)
        {
            errRoll =  Math.atan( targetPoint[0] / targetPoint[1] )*180/Math.PI 
            if( targetPoint[0] >= 0 && targetPoint[1] <= 0 )  errRoll=180+errRoll;
            if( targetPoint[0] <  0 && targetPoint[1] <= 0 )  errRoll=errRoll-180;
        }
        else
        {
            errRoll = -Roll;
        }
        errRoll/=180

        errRoll = Math.round(errRoll*1000)/1000
        accRoll = rollPid.cal(errRoll , elapsedTime)
        if(!accRoll) accRoll = 0;

        // Pitch PİD
        
        errPitch = -targetPoint[1]
        accPitch = pitchPid.cal(errPitch , elapsedTime)
        if(!accPitch) accPitch = 0;


        accRoll  = 1 * Math.round(accRoll*1000)/1000
        accPitch = 1 * Math.round(accPitch*1000)/1000
        accYaw   = 1 * Math.round(accYaw*1000)/1000
        console.log(Roll)
    }

    
    console.log(targetPoint)

    Target.angle -= accRoll 
    targetPoint = Target.calPos()
    Target.newPoint(targetPoint[0]-accYaw , targetPoint[1]-accPitch )
    Roll += accRoll 

    lastDate = startTime;
    drawPlane()
    drawYaw(accYaw)
    drawPitch(accPitch)
    drawRoll(accRoll)
}


function drawYaw(accYaw)
{
    offset = 10*accYaw/5
    kanatPos0 = [ canvas.width/2 + offset , canvas.height/2 - 25  ]
    kanatPos1 = [ canvas.width/2 + offset , canvas.height/2 - 75 ]
    stroke(kanatPos0,kanatPos1,"#0000FF" , "5")
}

function drawRoll(accRoll)
{
    offset = 10*accRoll/5
    kanatPos0 = [ canvas.width/2-175   , canvas.height/2 + offset  ]
    kanatPos1 = [ canvas.width/2-75    , canvas.height/2 + offset  ]
    kanatPos2 = [ canvas.width/2+75    , canvas.height/2 - offset  ]
    kanatPos3 = [ canvas.width/2+175   , canvas.height/2 - offset  ] 
    stroke(kanatPos0,kanatPos1,"#FF0000" , "5")
    stroke(kanatPos2,kanatPos3,"#FF0000" , "5")
}

function drawPitch(accPitch)
{
    offset = 10*accPitch/5
    kanatPos0 = [ canvas.width/2 - 40 , canvas.height/2 - offset  ]
    kanatPos1 = [ canvas.width/2 + 40 , canvas.height/2 - offset ]
    stroke(kanatPos0,kanatPos1,"#00FF00" , "5")
}

function drawPlane()
{
    kanatPos0 = [ canvas.width/2-200   , canvas.height/2    ]
    kanatPos1 = [ canvas.width/2-25    , canvas.height/2    ]
    kanatPos2 = [ canvas.width/2       , canvas.height/2+25 ]
    kanatPos3 = [ canvas.width/2+25    , canvas.height/2    ]
    kanatPos4 = [ canvas.width/2+200   , canvas.height/2    ] 

    stroke(kanatPos0,kanatPos1,"#000000" , "5")
    stroke(kanatPos1,kanatPos2,"#000000" , "5")
    stroke(kanatPos2,kanatPos3,"#000000" , "5")
    stroke(kanatPos3,kanatPos4,"#000000" , "5")
}


function whatSide( startPoint , endPoint  , point )
{
    return (endPoint[0] - startPoint[0]) * (point[1] - startPoint[1]) - (point[0] - startPoint[0]) * (endPoint[1] - startPoint[1])
}

function drawArc(x,y,r,i,j,color)
{
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = "2";
    c.arc( x, y, r, i, j);
    c.stroke();
}
function drawElipse(x,y,rx,ry,i,j,color)
{
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = "2";
    c.ellipse( x, y, rx,ry,0, i, j);
    c.stroke();
}
function paint(i,j,color,px,py)
{
    c.fillStyle = color
    c.fillRect(i-px/2, j-py/2,px, py);
}

function stroke (dot1,dot2 , color , size)
{
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = size;
    
    c.lineTo(dot1[0],dot1[1]);
    c.lineTo(dot2[0],dot2[1]);
    c.stroke();
}


animate();
init();
