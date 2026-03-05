import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

window.Pusher = Pusher;

const forceTLS = import.meta.env.VITE_REVERB_SCHEME === 'https';

const echo = new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: import.meta.env.VITE_REVERB_HOST,
    wsPort: import.meta.env.VITE_REVERB_PORT ?? 80,
    wssPort: import.meta.env.VITE_REVERB_PORT ?? 443,
    forceTLS: forceTLS,
    enabledTransports: ['ws', 'wss'],
    authorizer: (channel, options) => {
        return {
            authorize: (socketId, callback) => {
                const token = localStorage.getItem('token');
                fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'}/broadcasting/auth`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json',
                    },
                    body: JSON.stringify({
                        socket_id: socketId,
                        channel_name: channel.name
                    })
                })
                .then(response => {
                    if (!response.ok) throw new Error('Broadcasting auth failed');
                    return response.json();
                })
                .then(data => callback(false, data))
                .catch(error => {
                    // Log error hanya di mode development
                    if (import.meta.env.DEV) {
                        console.error("Reverb Auth Error:", error);
                    }
                    callback(true, error);
                });
            }
        };
    },
});

// Debugging Status Koneksi (Hanya muncul di mode development)
if (import.meta.env.DEV) {
    echo.connector.pusher.connection.bind('state_change', (states) => {
        console.log("WebSocket State:", states.current);
    });
}

export default echo;
