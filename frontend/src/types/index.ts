export type TicketStatus = "open" | "in_progress" | "in_review" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "critical";

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  is_active: boolean;
  created_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: number;
  title: string;
  description?: string;
  status: TicketStatus;
  priority: TicketPriority;
  author_id: string;
  assignee_id?: string;
  author: User;
  assignee?: User;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  content: string;
  ticket_id: string;
  author_id: string;
  author: User;
  created_at: string;
}

export interface Attachment {
  id: string;
  filename: string;
  file_size: number;
  content_type: string;
  ticket_id: string;
  uploaded_by: string;
  created_at: string;
}

export interface Notification {
  id: string;
  message: string;
  is_read: boolean;
  ticket_id?: string;
  created_at: string;
}