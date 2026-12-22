# Meridian

A standalone Three.js clock showing the device’s local time. [Open the clock](https://wtong2017.github.io/xr-clock/).

Drag or use the arrow keys to inspect the clock. Reset view returns it to face you. In a WebXR browser with a compatible headset, select **Enter VR**. The dial is two metres across, centred 2.4 metres ahead in local reference space. Use the headset’s system controls to exit.

## Development

Run `python3 -m http.server 8080 --bind 127.0.0.1` from this folder and open http://localhost:8080/. For headset access use HTTPS, such as the Pages URL.

GitHub Pages serves the root of main directly. No build step or external assets are required. Three.js r170 is included under its [MIT license](vendor/THREE-LICENSE.txt).
