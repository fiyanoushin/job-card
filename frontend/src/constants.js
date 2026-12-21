// Optional shop name from .env (VITE_SHOP_NAME). Empty -> generic titles.
export const SHOP_NAME = (import.meta.env.VITE_SHOP_NAME || '').trim()
export const APP_TITLE = SHOP_NAME || 'Service Job Card'

// Customer authorization wording from the printed job card.
export const AUTHORIZATION_TEXT =
  'I/We authorize the execution of the above jobs on the vehicle. I/We also understand that there may be a need ' +
  'for further repairs during the course of work and authorize the service shop to carry out such jobs/repairs as ' +
  'found necessary to make the vehicle road worthy. I/We leave the vehicle in the above condition at my own risk ' +
  'and shall not hold the service shop responsible for any loss or damage that may occur during storage, service ' +
  'or trials due to accidents, riots, fire, floods or any such happenings for reason beyond their control.'

/** A blank complaint row for the job card form. */
export const emptyItem = () => ({ complaint: '', category: '', jobs_done: '', estimated_cost: '', remark: '' })
