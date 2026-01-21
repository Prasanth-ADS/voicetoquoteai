import { motion } from 'framer-motion';

export default function AudioVisualizer({ isRecording }) {
    const bars = [0, 1, 2, 3, 4];

    return (
        <div style={{
            display: 'flex',
            gap: '6px',
            alignItems: 'center',
            height: '40px',
            justifyContent: 'center',
            margin: '10px 0'
        }}>
            {bars.map((i) => (
                <motion.div
                    key={i}
                    style={{
                        width: '6px',
                        backgroundColor: '#555',
                        borderRadius: '99px',
                    }}
                    animate={isRecording ? {
                        height: [12, 32, 12],
                        backgroundColor: ['#a855f7', '#646cff', '#a855f7']
                    } : {
                        height: 8,
                        backgroundColor: '#555'
                    }}
                    transition={isRecording ? {
                        duration: 0.8,
                        repeat: Infinity,
                        delay: i * 0.1,
                        ease: "easeInOut"
                    } : { duration: 0.3 }}
                />
            ))}
        </div>
    );
}
