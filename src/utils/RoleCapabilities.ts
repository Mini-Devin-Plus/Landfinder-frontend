import { User, OwnershipContext } from '../types/database';

export type UserRole = User['role'];

/**
 * Centralized role capability system
 * Defines what each role CAN do, not what they ARE
 * IMPORTANT: OwnershipContext enables auditability and trust enforcement
 */
export class RoleCapabilities {
  
  /**
   * Determines if a role can list properties
   */
  static canListProperty(role: UserRole): boolean {
    return ['Agent', 'Seller', 'Landlord'].includes(role);
  }

  /**
   * FUTURE-SAFE: Determines if a role can create property with ownership context
   * Currently calls existing logic, ready for ownership-based rules
   */
  static canCreateProperty(role: UserRole, ownershipContext?: OwnershipContext): boolean {
    // IMPORTANT: OwnershipContext enables auditability and trust enforcement
    // For now, use existing role-based logic
    return this.canListProperty(role);
  }

  /**
   * FUTURE-SAFE: Determines if a role can manage property with ownership context
   * Currently calls existing logic, ready for ownership-based rules
   */
  static canManageProperty(role: UserRole, ownershipContext?: OwnershipContext): boolean {
    // IMPORTANT: OwnershipContext enables auditability and trust enforcement
    // For now, use existing role-based logic
    return this.canListProperty(role);
  }

  /**
   * FUTURE-SAFE: Determines if a role can list properties for others
   * Ready for agent-landlord relationship enforcement
   */
  static canListForOthers(role: UserRole): boolean {
    // IMPORTANT: OwnershipContext enables auditability and trust enforcement
    // Agents can list for landlords (future enforcement)
    return role === 'Agent';
  }

  /**
   * Determines if a role requires subscription (future use)
   */
  static requiresSubscription(role: UserRole): boolean {
    return ['Agent', 'Seller', 'Landlord'].includes(role);
  }

  /**
   * Determines if a role pays commission (future use)
   * Commission rules enforced at transaction time (future step)
   */
  static paysCommission(role: UserRole): boolean {
    return ['Tenant', 'Buyer', 'Seller', 'Landlord'].includes(role);
  }

  /**
   * Determines if a role can view properties
   */
  static canViewProperties(role: UserRole): boolean {
    return true; // All roles can view properties
  }

  /**
   * Determines if a role can make offers/rent
   */
  static canMakeOffers(role: UserRole): boolean {
    return ['Tenant', 'Buyer'].includes(role);
  }

  /**
   * Determines if a role requires active subscription to list properties
   */
  static requiresActiveSubscription(role: UserRole): boolean {
    return ['Agent', 'Seller', 'Landlord'].includes(role);
  }

  /**
   * Determines if a role can create property with subscription status
   */
  static canCreatePropertyWithSubscription(role: UserRole, hasActiveSubscription: boolean): boolean {
    if (!this.canListProperty(role)) {
      return false;
    }
    
    if (this.requiresActiveSubscription(role)) {
      return hasActiveSubscription;
    }
    
    return true;
  }

  /**
   * Gets user-friendly error message for unauthorized actions
   */
  static getUnauthorizedMessage(role: UserRole, action: string): string {
    switch (action) {
      case 'list_property':
        return `${role}s cannot list properties. Only Agents, Sellers, and Landlords can list properties.`;
      default:
        return `This action is not available for ${role}s.`;
    }
  }
}