/* Input rules, outputs and the eight projects. Code is MicroPython for micro:bit. */
const INPUTS={
 soil:{part:'soil',label:'Soil Moisture Sensor',rule:'the soil is dry',test:v=>v<.35,idle:.75,pin:'P0'},
 climate:{part:'climate',label:'Temperature and Humidity Sensor',rule:'it is hot',test:v=>v>.6,idle:.3,pin:'P0 (data)'},
 ultrasonic:{part:'ultrasonic',label:'Ultrasonic Sensor',rule:'an object is near',test:v=>v<.25,idle:.8,pin:'P8 trig, P12 echo'},
 pir:{part:'pir',label:'PIR Motion Sensor',rule:'someone moves',test:v=>{const x=345-v*210;return x<295&&x>130},idle:0,pin:'P2'},
 sound:{part:'sound',label:'Sound Sensor',rule:'it is loud',test:v=>v>.6,idle:.15,pin:'P0'},
 rfid:{part:'rfid',label:'RFID Module with Card',rule:'a card is scanned',test:v=>(225-v*185)<110,idle:0,pin:'several (model dependent)'},
 light:{part:'microbit',label:'Light sensor (built into micro:bit)',rule:'it is dark',test:v=>v<.35,idle:.85,pin:'none (built in)'}
};
const OUTPUTS={
 pump:{on:.9,off:0,does:'the water pump runs',pin:'P1',driver:true},
 fan:{on:.9,off:0,does:'the fan spins',pin:'P1',driver:true},
 motor:{on:.9,off:0,does:'the DC motor spins',pin:'P1',driver:true},
 servo:{on:.5,off:0,does:'the servo turns to 90°',pin:'P1'},
 led:{on:1,off:0,does:'the LED lights up',pin:'P1'},
 buzzer:{on:1,off:0,does:'the buzzer beeps',pin:'P1'},
 oled:{on:.9,off:0,does:'the OLED shows a new message',pin:'P19 SCL, P20 SDA'}
};
const PROJECTS=[
{name:'Automatic Smart Fan',i:'climate',o:'fan',result:'The fan runs when the micro:bit warms to 30 °C or more and stops when it cools.',note:'This starter code uses the temperature sensor built into the micro:bit, so no driver library is needed. The kit sensor needs a library that matches its model.',
code:`from microbit import *

while True:
    if temperature() >= 30:
        pin1.write_digital(1)   # fan on
    else:
        pin1.write_digital(0)
    sleep(1000)`},
{name:'Smart Plant Watering',i:'soil',o:'pump',result:'Dry soil starts the pump. The pump stops when the soil reading shows enough water.',note:'Sensors differ: some read higher when wet, others lower. Print your dry and wet readings first, then set DRY.',
code:`from microbit import *

DRY = 400   # calibrate for your sensor

while True:
    if pin0.read_analog() < DRY:
        pin1.write_digital(1)   # pump on, via driver
        sleep(1000)
        pin1.write_digital(0)
    sleep(3000)                 # let water soak in`},
{name:'Ultrasonic Distance Detector',i:'ultrasonic',o:'buzzer',result:'The distance scrolls on the LED display and the buzzer sounds when an object is closer than 20 cm.',note:'Confirm the Echo signal is safe for 3 V pins.',
code:`from microbit import *
from machine import time_pulse_us
from utime import sleep_us

while True:
    pin8.write_digital(0)
    sleep_us(2)
    pin8.write_digital(1)
    sleep_us(10)
    pin8.write_digital(0)
    t = time_pulse_us(pin12, 1)
    if t > 0:
        cm = t // 58
        pin1.write_digital(1 if cm < 20 else 0)
        display.scroll(cm)
    sleep(200)`},
{name:'Motion Detection Alarm',i:'pir',o:'buzzer',result:'Movement shows a face and sounds the buzzer.',note:'For a passive buzzer, use music.pitch() instead of write_digital().',
code:`from microbit import *

while True:
    if pin2.read_digital():
        display.show(Image.SURPRISED)
        pin1.write_digital(1)
    else:
        display.clear()
        pin1.write_digital(0)
    sleep(100)`},
{name:'Smart Night Light',i:'light',o:'led',result:'The LED turns on in the dark and off in bright light.',note:'The light level runs from 0 to 255. Adjust 50 for your room.',
code:`from microbit import *

while True:
    if display.read_light_level() < 50:
        pin1.write_digital(1)
    else:
        pin1.write_digital(0)
    sleep(200)`},
{name:'Automatic Door',i:'pir',o:'servo',result:'The door arm swings open when someone moves, then closes after three seconds.',note:'Servo pulse values may need small changes for your servo.',
code:`from microbit import *

pin1.set_analog_period(20)
CLOSED, OPEN = 26, 77   # about 0 and 90 degrees

while True:
    if pin2.read_digital():
        pin1.write_analog(OPEN)
        sleep(3000)
    pin1.write_analog(CLOSED)
    sleep(100)`},
{name:'Smart Parking System',i:'ultrasonic',o:'servo',result:'When a car comes within 15 cm, the barrier arm lifts. It lowers when the car leaves.',note:'Confirm the Echo signal is safe for 3 V pins.',
code:`from microbit import *
from machine import time_pulse_us
from utime import sleep_us

pin1.set_analog_period(20)

while True:
    pin8.write_digital(0)
    sleep_us(2)
    pin8.write_digital(1)
    sleep_us(10)
    pin8.write_digital(0)
    t = time_pulse_us(pin12, 1)
    near = 0 < t < 15 * 58
    pin1.write_analog(77 if near else 26)
    sleep(500)`},
{name:'Temperature Monitoring',i:'climate',o:'oled',result:'The temperature scrolls on the micro:bit. The simulation also shows it on an OLED.',note:'This code uses the built-in temperature sensor and LED display. Add your OLED’s driver to show it on the OLED.',
code:`from microbit import *

while True:
    display.scroll(str(temperature()) + " C")
    sleep(2000)`}
];
