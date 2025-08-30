// frontend/src/lib/visitorId.js
import { v4 as uuidv4 } from 'uuid';

const VISITOR_ID_KEY = 'techaeros_visitor_id';

export const getVisitorId = () => {
  if (typeof window === 'undefined') {
    return null; // Cannot get visitorId on the server
  }
  
  let visitorId = localStorage.getItem(VISITOR_ID_KEY);
  
  if (!visitorId) {
    visitorId = uuidv4();
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
  }
  
  return visitorId;
};