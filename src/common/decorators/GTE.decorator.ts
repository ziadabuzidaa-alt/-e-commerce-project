import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'Gte', async: false })
export class GteFields<T = any> implements ValidatorConstraintInterface {
  validate(value: T, args: ValidationArguments) {
    console.log(args);
    return value < (args.object as any)[args.constraints[0]];
  }
  defaultMessage(args?: ValidationArguments): string {
    return `can not accept ${args?.property} to be less than ${args?.constraints[0]}`;
  }
}

export function IsGte<T = any>(
  constraints: string[] = [],
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints,
      validator: GteFields<T>,
    });
  };
}
