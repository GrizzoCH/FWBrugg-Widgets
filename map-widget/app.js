// --- CONFIGURATION ---
// Replace with your actual Cloudflare Worker URL
const API_URL = "https://fire-map-api.nexusteddy.workers.dev"; 
// Replace with your chosen shared secret
const STATION_KEY = "f[8M28$1vBm,"; 

let map;
let drawnItems = null;
let currentLayer;
let isAuthorized = false;

// Initialize the map
function initMap() {
    // Default center: Brugg AG, Switzerland (approx 51.912, 8.142)
    // Zoom 12 provides a view of about a 5km radius
    map = L.map('map').setView([51.912, 8.142], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Create a feature group to store drawn items
    drawnItems = L.featureGroup();
    drawnItems.addTo(map);

    // Initialize drawing tools only if authorized
    if (isAuthorized) {
        const drawControl = new L.Control.Draw({
            edit: {
                featureGroup: drawnItems
            },
            add: {
                marker: true,
                polyline: true,
                polygon: true,
                circle: false
            }
        });
        map.addControl(drawControl);

        map.on(L.Draw.Event.CREATED, function (e) {
            const layer = e.layer;
            drawnItems.addLayer(layer);
            openSidebar(layer);
        });

        map.on(L.Draw.Event.EDITED, function (e) {
            console.log("Features updated");
        });

        map.on(L.Draw.Event.DELETED, function (e) {
            console.log("Features deleted");
        });
    } else {
        console.log("Drawing tools are locked. Please enter the station key.");
    }

    // Show modal when clicking anywhere on the map
    map.on('click', function(e) {
        if (!isAuthorized) {
            const modal = document.getElementById('password-modal');
            if (modal) modal.classList.remove('hidden');
        }
    });
}

// Sidebar Logic
const sidebar = document.getElementById('sidebar');
const closeBtn = document.getElementById('close-sidebar');
const saveBtn = document.getElementById('save-btn');
const cancelBtn = document.getElementById('cancel-btn');
const passwordModal = document.getElementById('password-modal');
const keyInput = document.getElementById('station-key-input');
const confirmKeyBtn = document.getElementById('confirm-key-btn');
const closeModalBtn = document.getElementById('close-modal-btn');

function openSidebar(layer) {
    sidebar.classList.remove('hidden');
    currentLayer = layer;

    if (layer.feature && layer.feature.properties) {
        const props = layer.feature.properties;
        document.getElementById('title').value = props.title || '';
        document.getElementById('note').value = props.note || '';
        document.getElementById('type').value = props.type || 'construction';
        document.getElementById('date_from').value = props.date_from || '';
        document.getElementById('date_until').value = props.date_until || '';
    } else {
        document.getElementById('title').value = '';
        document.getElementById('note').value = '';
        document.getElementById('type').value = 'construction';
        document.getElementById('date_from').value = '';
        document.getElementById('date_until').value = '';
    }
}

closeBtn.addEventListener('click', () => {
    sidebar.classList.add('hidden');
});

cancelBtn.addEventListener('click', () => {
    sidebar.classList.add('hidden');
});

confirmKeyBtn.addEventListener('click', () => {
    const enteredKey = keyInput.value;
    if (enteredKey === STATION_KEY) {
        isAuthorized = true;
        passwordModal.classList.add('hidden');
        
        // Re-initialize drawing tools now that we are authorized
        const drawControl = new L.Control.Draw({
            edit: {
                featureGroup: drawnItems
            },
            add: {
                marker: true,
                polyline: true,
                polygon: true,
                circle: false
            }
        });
        map.addControl(drawControl);

        map.on(L.Draw.Event.CREATED, function (e) {
            const layer = e.layer;
            drawnItems.addLayer(layer);
            openSidebar(layer);
        });

        map.on(L.Draw.Event.EDITED, function (e) {
            console.log("Features updated");
        });

        map.on(L.Draw.Event.DELETED, function (e) {
            console.log("Features deleted");
        });

        alert("Zugriff gewährt!");
    } else {
        alert("Falscher Schlüssel!");
    }
});

saveBtn.addEventListener('click', async () => {
    if (currentLayer) {
        const title = document.getElementById('title').value;
        const note = document.getElementById('note').value;
        const type = document.getElementById('type').value;
        const dateFrom = document.getElementById('date_from').value;
        const dateUntil = document.getElementById('date_until').value;

        // Ensure feature object exists
        if (!currentLayer.feature) {
            currentLayer.feature = {};
        }

        currentLayer.feature.properties = {
            title,
            note,
            type,
            date_from: dateFrom,
            date_until: dateUntil
        };

        const geoJsonData = JSON.stringify(drawnItems.toGeoJSON());

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${STATION_KEY}`,
                    "Content-Type": "application/json"
                },
                body: geoJsonData
            });

            if (response.ok) {
                alert("Gespeichert!");
                sidebar.classList.add('hidden');
            } else {
                alert("Fehler beim Speichern. Schlüssel korrekt?");
            }
        } catch (e) {
            console.error("Save failed:", e);
            alert("Verbindung zum Server fehlgeschlagen.");
        }
    }
});

// Run init
document.addEventListener('DOMContentLoaded', initMap);
