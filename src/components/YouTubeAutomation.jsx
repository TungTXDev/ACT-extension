import ProgressTracker from './ProgressTracker';

const YouTubeAutomation = ({ isRunning, onComplete }) => {
    return (
        <>
            {isRunning && (
                <ProgressTracker
                    isRunning={isRunning}
                    onComplete={onComplete}
                />
            )}
        </>
    );
};

export default YouTubeAutomation;
