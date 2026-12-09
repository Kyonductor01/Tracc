
import {
    StyleSheet,
    Text,
    View,
    Pressable,
  } from 'react-native';
  
  import type {
    RestTimerStatus,
  } from '../types/restTimer';
  
  type RestTimerProps = {
    status: RestTimerStatus;
    remainingSeconds: number;
    progress: number;
    defaultDuration: number;
    onStart: () => void;
    onPause: () => void;
    onResume: () => void;
    onSkip: () => void;
    onAdjustTime: (seconds: number) => void;
    onOpenSettings?: () => void;
  };
  
  function formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;
  
    return (
      String(minutes).padStart(2, '0') +
      ':' +
      String(remaining).padStart(2, '0')
    );
  }
  
  export default function RestTimer({
    status,
    remainingSeconds,
    progress,
    defaultDuration,
    onStart,
    onPause,
    onResume,
    onSkip,
    onAdjustTime,
    onOpenSettings,
  }: RestTimerProps) {
    const isIdle = status === 'idle';
    const isPaused = status === 'paused';
    const isCompleted = status === 'completed';
  
    const progressWidth =
      Math.min(100, Math.max(0, progress * 100));
  
    if (isIdle) {
      return (
        <View style={styles.idleContainer}>
          <Pressable
            style={styles.startButton}
            onPress={onStart}
            accessibilityRole="button"
          >
            <Text style={styles.startButtonText}>
              Start rest timer
            </Text>
  
            <Text style={styles.defaultDuration}>
              {formatTime(defaultDuration)}
            </Text>
          </Pressable>
  
          {onOpenSettings && (
            <Pressable
              style={styles.settingsButton}
              onPress={onOpenSettings}
              accessibilityRole="button"
              accessibilityLabel="Rest timer settings"
            >
              <Text style={styles.settingsText}>
                ⚙
              </Text>
            </Pressable>
          )}
        </View>
      );
    }
  
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text
            style={[
              styles.statusLabel,
              isCompleted && styles.completedLabel,
            ]}
          >
            {isCompleted
              ? 'REST COMPLETE'
              : isPaused
                ? 'REST PAUSED'
                : 'REST TIMER'}
          </Text>
  
          <View style={styles.headerActions}>
            {onOpenSettings && (
              <Pressable
                style={styles.headerButton}
                onPress={onOpenSettings}
                accessibilityRole="button"
                accessibilityLabel="Rest timer settings"
              >
                <Text style={styles.settingsText}>
                  ⚙
                </Text>
              </Pressable>
            )}
  
            <Pressable
              style={styles.headerButton}
              onPress={onSkip}
              accessibilityRole="button"
              accessibilityLabel="Dismiss rest timer"
            >
              <Text style={styles.closeText}>
                ×
              </Text>
            </Pressable>
          </View>
        </View>
  
        <View style={styles.timerRow}>
          <Pressable
            style={[
              styles.adjustButton,
              isCompleted && styles.disabledButton,
            ]}
            disabled={isCompleted}
            onPress={() => onAdjustTime(-15)}
            accessibilityRole="button"
            accessibilityLabel="Subtract 15 seconds"
          >
            <Text style={styles.adjustButtonText}>
              −15s
            </Text>
          </Pressable>
  
          <View style={styles.timeContainer}>
            <Text
              style={[
                styles.timerValue,
                isPaused && styles.pausedValue,
              ]}
            >
              {formatTime(remainingSeconds)}
            </Text>
  
            {isCompleted && (
              <Text style={styles.completedMessage}>
                Ready for your next set
              </Text>
            )}
          </View>
  
          <Pressable
            style={[
              styles.adjustButton,
              isCompleted && styles.disabledButton,
            ]}
            disabled={isCompleted}
            onPress={() => onAdjustTime(15)}
            accessibilityRole="button"
            accessibilityLabel="Add 15 seconds"
          >
            <Text style={styles.adjustButtonText}>
              +15s
            </Text>
          </Pressable>
        </View>
  
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progressWidth}%`,
              },
              isPaused && styles.pausedProgress,
            ]}
          />
        </View>
  
        <View style={styles.actionRow}>
          {!isCompleted && (
            <Pressable
              style={styles.secondaryButton}
              onPress={
                isPaused ? onResume : onPause
              }
              accessibilityRole="button"
            >
              <Text style={styles.secondaryButtonText}>
                {isPaused ? 'Resume' : 'Pause'}
              </Text>
            </Pressable>
          )}
  
          <Pressable
            style={styles.primaryButton}
            onPress={onSkip}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>
              {isCompleted ? 'Done' : 'Skip rest'}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }
  
  const styles = StyleSheet.create({
    container: {
      backgroundColor: '#222222',
      borderRadius: 14,
      borderWidth: 1,
      borderColor: '#444444',
      padding: 16,
      marginTop: 12,
    },
  
    idleContainer: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
    },
  
    startButton: {
      flex: 1,
      backgroundColor: '#222222',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: '#444444',
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
  
    startButtonText: {
      color: '#B8F36B',
      fontSize: 14,
      fontWeight: '600',
    },
  
    defaultDuration: {
      color: '#A0A0A0',
      fontSize: 13,
      fontVariant: ['tabular-nums'],
    },
  
    settingsButton: {
      backgroundColor: '#222222',
      borderRadius: 10,
      width: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
  
    settingsText: {
      color: '#A0A0A0',
      fontSize: 22,
    },
  
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
  
    statusLabel: {
      color: '#A0A0A0',
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 1.5,
    },
  
    completedLabel: {
      color: '#B8F36B',
    },
  
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
  
    headerButton: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
  
    closeText: {
      color: '#A0A0A0',
      fontSize: 26,
    },
  
    timerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginTop: 12,
    },
  
    timeContainer: {
      flex: 1,
      alignItems: 'center',
    },
  
    timerValue: {
      color: '#B8F36B',
      fontSize: 42,
      fontWeight: 'bold',
      fontVariant: ['tabular-nums'],
    },
  
    pausedValue: {
      color: '#A0A0A0',
    },
  
    completedMessage: {
      color: '#A0A0A0',
      fontSize: 11,
      textAlign: 'center',
      marginTop: 4,
    },
  
    adjustButton: {
      backgroundColor: '#333333',
      borderRadius: 8,
      paddingVertical: 12,
      paddingHorizontal: 12,
      minWidth: 55,
      alignItems: 'center',
    },
  
    adjustButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '600',
    },
  
    disabledButton: {
      opacity: 0.3,
    },
  
    progressTrack: {
      height: 6,
      backgroundColor: '#414141',
      borderRadius: 3,
      overflow: 'hidden',
      marginTop: 16,
    },
  
    progressFill: {
      height: '100%',
      backgroundColor: '#B8F36B',
      borderRadius: 3,
    },
  
    pausedProgress: {
      backgroundColor: '#888888',
    },
  
    actionRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 16,
    },
  
    primaryButton: {
      flex: 1,
      backgroundColor: '#B8F36B',
      borderRadius: 8,
      paddingVertical: 12,
      alignItems: 'center',
    },
  
    primaryButtonText: {
      color: '#121212',
      fontSize: 14,
      fontWeight: 'bold',
    },
  
    secondaryButton: {
      flex: 1,
      backgroundColor: '#333333',
      borderRadius: 8,
      paddingVertical: 12,
      alignItems: 'center',
    },
  
    secondaryButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },
  });
  