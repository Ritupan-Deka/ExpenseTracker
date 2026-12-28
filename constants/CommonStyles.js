import { StyleSheet } from 'react-native';
import Colors from './Colors';

export default StyleSheet.create({
    section: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.text,
    },
    linkText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.accent,
    },
    emptyText: {
        padding: 20,
        fontSize: 16,
        lineHeight: 23,
        color: Colors.secondary,
    },
    input: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        fontSize: 16,
        color: Colors.text,
    },
    button: {
        backgroundColor: Colors.accent,
        borderRadius: 26,
        minHeight: 52,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: Colors.background,
        fontSize: 16,
        fontWeight: '700',
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 8,
    }
});
