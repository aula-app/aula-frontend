import { databaseRequest, GenericListRequest, GenericResponse } from '@/services/requests';
import { StatusTypes } from '@/types/Generics';
import { MessageType } from '@/types/Scopes';

/**
 * Get a list of messages from the database.
 */

interface GetMessagesResponse extends GenericResponse {
  data: MessageType[] | null;
}

export const getAllMessages = async (args: GenericListRequest): Promise<GetMessagesResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'getMessages',
      arguments: args,
    },
    []
  );

  return response as GetMessagesResponse;
};

/**
 * Get a list of messages from the database.
 */

export const getPersonalMessages = async (status: StatusTypes = 1): Promise<GetMessagesResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'getPersonalMessagesByUser',
      arguments: { status },
    },
    ['user_id']
  );

  return response as GetMessagesResponse;
};

export const getAdminMessages = async (status: StatusTypes = 1): Promise<GetMessagesResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'getAdminMessages',
      arguments: { status },
    },
    ['user_id']
  );

  return response as GetMessagesResponse;
};

interface MessageArguments {
  headline?: string;
  body?: string;
  status?: StatusTypes;
}

export interface ReportArguments {
  report?: string;
  content?: string;
  status?: StatusTypes;
}

export interface BugArguments {
  content?: string;
  status?: StatusTypes;
}

/**
 * Create a message messages on the database.
 */

interface AddMessageArguments extends MessageArguments {
  msg_type?: number;
  target_id?: string | number | null;
  target_group?: string | number | null;
}

export const addMessage = async (args: AddMessageArguments): Promise<GenericResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'addMessage',
      arguments: { ...args },
    },
    ['creator_id', 'updater_id']
  );

  return response as GenericResponse;
};

interface EditMessageArguments extends AddMessageArguments {
  message_id: number;
}

export const editMessage = async (args: EditMessageArguments): Promise<GenericResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'editMessage',
      arguments: { ...args },
    },
    ['creator_id', 'updater_id']
  );

  return response as GenericResponse;
};

/**
 * Sets message Status.
 */

interface MessageStatusArguments {
  status: StatusTypes;
  message_id: string;
}

export const setMessageStatus = async (args: MessageStatusArguments): Promise<GenericResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'setMessageStatus',
      arguments: args,
    },
    ['updater_id']
  );

  return response as GenericResponse;
};

/**
 * Removes a message from the database
 */

export async function deleteMessage(id: string): Promise<GenericResponse> {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'deleteMessage',
      arguments: {
        message_id: id,
      },
    },
    ['updater_id']
  );

  return response as GenericResponse;
}

/**
 * Adds a new report to the database
 */

export const addReport = async (args: MessageArguments): Promise<GetMessagesResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'addMessage',
      arguments: {
        msg_type: 4,
        ...args,
      },
    },
    ['creator_id']
  );

  return response as GetMessagesResponse;
};

export const addBug = async (args: MessageArguments): Promise<GetMessagesResponse> => {
  const response = await databaseRequest(
    {
      model: 'Message',
      method: 'addMessage',
      arguments: {
        msg_type: 5,
        ...args,
      },
    },
    ['creator_id']
  );

  return response as GetMessagesResponse;
};
