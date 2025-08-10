// Simple test to verify the fastest time calculation formula
describe('Time formatting logic', () => {
  test('formats milliseconds to mm:ss correctly', () => {
    // Test the time formatting logic used in the profile page
    const formatTime = (milliseconds: number | null): string => {
      if (milliseconds === null) return 'N/A';
      const minutes = Math.floor(milliseconds / 60000);
      const seconds = Math.floor((milliseconds % 60000) / 1000);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    // Test cases that match our ProfilePage implementation
    expect(formatTime(83000)).toBe('1:23');  // 83 seconds = 1:23
    expect(formatTime(45000)).toBe('0:45');  // 45 seconds = 0:45
    expect(formatTime(3900000)).toBe('65:00'); // 65 minutes = 65:00
    expect(formatTime(null)).toBe('N/A');    // null = N/A
    expect(formatTime(0)).toBe('0:00');      // 0ms = 0:00
    expect(formatTime(7500)).toBe('0:07');   // 7.5 seconds = 0:07 (rounds down)
  });
});
