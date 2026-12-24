/**
 * Static category structure. The book catalogue comes from live providers and
 * the curated open-textbook catalogue (src/services/providers/curatedCatalogue.js).
 * The `subject` value is the filter used against unified results.
 */

export const categories = [
  // Academic disciplines (priority coverage)
  { id: 'computer-science', name: 'Computer Science', type: 'academic', icon: 'Cpu', subject: 'computer science' },
  { id: 'mathematics', name: 'Mathematics', type: 'academic', icon: 'Sigma', subject: 'mathematics' },
  { id: 'physics', name: 'Physics', type: 'academic', icon: 'Atom', subject: 'physics' },
  { id: 'chemistry', name: 'Chemistry', type: 'academic', icon: 'FlaskConical', subject: 'chemistry' },
  { id: 'biology', name: 'Biology', type: 'academic', icon: 'Leaf', subject: 'biology' },
  { id: 'engineering', name: 'Engineering', type: 'academic', icon: 'Wrench', subject: 'engineering' },
  { id: 'economics', name: 'Economics', type: 'academic', icon: 'TrendingUp', subject: 'economics' },
  { id: 'business', name: 'Business', type: 'academic', icon: 'Briefcase', subject: 'business' },
  { id: 'social-sciences', name: 'Social Sciences', type: 'academic', icon: 'Users', subject: 'social sciences' },
  { id: 'medicine-health', name: 'Medicine & Health', type: 'academic', icon: 'HeartPulse', subject: 'medicine' },
  // General reading
  { id: 'literature', name: 'Literature', type: 'general', icon: 'Feather', subject: 'literature' },
  { id: 'history', name: 'History', type: 'general', icon: 'Landmark', subject: 'history' },
];
