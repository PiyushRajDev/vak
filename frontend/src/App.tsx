
import { useEffect, useState } from "react";
import "./App.css";
import RoomLobby, { type RoomSession } from "./components/RoomLobby";
import RoomPresence from "./components/RoomPresence";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ?? "";

let backendPrewarmSent = false;

function App() {
    useEffect(() => {
        if (backendPrewarmSent) return;

        const backendUrl = import.meta.env.VITE_API_URL;
        if (!backendUrl) return;

        backendPrewarmSent = true;

        let normalizedBackendUrl = backendUrl;
        while (normalizedBackendUrl.endsWith("/")) {
            normalizedBackendUrl = normalizedBackendUrl.slice(0, -1);
        }

        const healthUrl = normalizedBackendUrl + "/api/health";
        void fetch(healthUrl, {
            mode: "no-cors",
            credentials: "omit",
        }).catch(() => undefined);
    }, []);

    const [roomSession, setRoomSession] =
        useState<RoomSession | null>(() => {
            if (typeof window === "undefined") return null;
            const params = new URLSearchParams(window.location.search);
            if (params.get("mock") === "room") {
                return {
                    roomCode: "VAK789",
                    participantId: "mock-p1",
                    participantToken: "mock-token",
                    displayName: "Priya",
                    spokenLanguage: "hi-IN",
                    preferredLanguage: "ta-IN",
                    isAdmin: true,
                };
            }
            return null;
        });
    const [playbackContext, setPlaybackContext] =
        useState<AudioContext | null>(null);
    const [micStream, setMicStream] = useState<MediaStream | null>(null);

    const leaveRoom = async () => {
        if (!roomSession) return;

        if (micStream) {
            micStream.getTracks().forEach(track => track.stop());
            setMicStream(null);
        }

        if (playbackContext && playbackContext.state !== "closed") {
            void playbackContext.close();
            setPlaybackContext(null);
        }

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/rooms/${roomSession.roomCode}/participants/${roomSession.participantId}`,
                {
                    method: "DELETE",
                    headers: {
                        "x-participant-token": roomSession.participantToken,
                    },
                }
            );

            if (!response.ok && response.status !== 404) {
                throw new Error(`Could not leave room (${response.status})`);
            }
        } catch {
            // Ignore leave errors — navigate away regardless
        } finally {
            setRoomSession(null);
        }
    };

    if (!roomSession) {
        return (
            <RoomLobby
                onJoined={(session, stream, ctx) => {
                    setRoomSession(session);
                    setMicStream(stream);
                    setPlaybackContext(ctx);
                }}
            />
        );
    }

    return (
        <RoomPresence
            roomSession={roomSession}
            playbackContext={playbackContext}
            initialMicStream={micStream}
            onLeaveRoom={() => void leaveRoom()}
        />
    );
}

export default App;
