import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { File, Download, Search, Trash2 } from 'lucide-react';

const ImagePreview = ({ fileId, filename, className, onOpen }) => {
    const [imageUrl, setImageUrl] = useState(null);
    const [isImage, setIsImage] = useState(false);

    useEffect(() => {
        const ext = filename.split('.').pop().toLowerCase();
        if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'].includes(ext)) {
            setIsImage(true);
            fetchImage();
        }
    }, [fileId, filename]);

    const fetchImage = async () => {
        try {
            const response = await api.get(`/loot/${fileId}/download`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            setImageUrl(url);
        } catch (err) {
            console.error("Failed to load image preview", err);
            setIsImage(false);
        }
    };

    if (isImage && imageUrl) {
        return (
            <div
                onClick={() => onOpen(imageUrl, filename)}
                className={`overflow-hidden rounded-lg bg-gray-950 flex items-center justify-center relative group-hover:opacity-90 transition-opacity cursor-zoom-in ${className}`}
            >
                <img src={imageUrl} alt={filename} className="w-full h-full object-cover pointer-events-none" />
            </div>
        );
    }

    return (
        <div className={`bg-gray-800 rounded-lg text-accent-primary group-hover:bg-accent-primary group-hover:text-white transition-colors flex items-center justify-center ${className}`}>
            <File size={24} />
        </div>
    );
};

const Loot = () => {
    const [loot, setLoot] = useState([]);
    const [lightbox, setLightbox] = useState(null); // { url, title }

    const fetchLoot = async () => {
        try {
            const res = await api.get('/loot/');
            setLoot(res.data);
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        fetchLoot();
    }, []);

    const handleDelete = async (id) => {
        // Removed confirm dialog for smoother UX
        console.log("Deleting loot:", id);
        try {
            await api.delete(`/loot/${id}`);
            setLoot(prev => prev.filter(l => l.id !== id));
        } catch (err) {
            console.error("Delete failed:", err);
            alert("Failed to delete loot: " + (err.response?.data?.detail || err.message));
        }
    };

    const handleDownload = async (fileId, filename) => {
        try {
            const response = await api.get(`/loot/${fileId}/download`, {
                responseType: 'blob',
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error("Download failed", err);
        }
    };

    return (
        <div>
            <h2 className="text-3xl font-bold text-white mb-8">EXFILTRATED LOOT</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {loot.map((file) => (
                    <div key={file.id} className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-accent-primary/50 transition-all shadow-lg group">
                        <div className="flex items-start justify-between mb-4">
                            <ImagePreview
                                fileId={file.id}
                                filename={file.filename}
                                className="w-16 h-16 mr-3 border border-gray-800"
                                onOpen={(url, title) => setLightbox({ url, title })}
                            />

                            <div className="flex gap-2">
                                {/* Delete Button */}
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleDelete(file.id);
                                    }}
                                    className="text-gray-500 hover:text-accent-danger transition-colors p-1"
                                    title="Delete File"
                                >
                                    <Trash2 size={18} />
                                </button>
                                <button
                                    onClick={() => handleDownload(file.id, file.filename)}
                                    className="text-gray-500 hover:text-white transition-colors p-1"
                                    title="Download"
                                >
                                    <Download size={18} />
                                </button>
                            </div>
                        </div>
                        <h3 className="text-white font-bold truncate mb-1" title={file.filename}>{file.filename}</h3>
                        <p className="text-xs text-gray-500 font-mono mb-4">{new Date(file.timestamp).toLocaleString()}</p>
                        <div className="text-xs text-gray-600 bg-gray-950 p-2 rounded truncate font-mono">
                            ID: {file.id}
                        </div>
                        <div className="mt-2 text-xs text-gray-500">
                            Agent: <span className="text-gray-300">{file.agent_id.substring(0, 8)}...</span>
                        </div>
                    </div>
                ))}
            </div>
            {loot.length === 0 && (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-800 rounded-xl text-gray-500">
                    <Search size={48} className="mb-4 opacity-50" />
                    <p>NO FILES EXFILTRATED</p>
                </div>
            )}

            {/* Lightbox Modal */}
            {lightbox && (
                <div
                    className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
                    onClick={() => setLightbox(null)}
                >
                    <img
                        src={lightbox.url}
                        alt={lightbox.title}
                        className="max-h-full max-w-full rounded shadow-2xl border border-gray-700"
                        onClick={(e) => e.stopPropagation()} // Allow clicking image without closing? No, standard behavior is close. But user might want to inspect. Let's keep click-outside-to-close.
                    />
                    <button className="absolute top-4 right-4 text-white hover:text-accent-primary">
                        ✕
                    </button>
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded-full text-sm font-mono backdrop-blur-md border border-white/10">
                        {lightbox.title}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Loot;
