import json
from decimal import Decimal

from django.db import transaction
from django.http import JsonResponse
from django.shortcuts import render
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods
from django.views.generic import TemplateView

from products.models import Product

from .models import Bill, BillItem


@method_decorator(ensure_csrf_cookie, name="dispatch")
class BillingPageView(TemplateView):
    template_name = "billing/billing.html"


@require_http_methods(["POST"])
def save_bill(request):
    try:
        payload = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON payload."}, status=400)

    items = payload.get("items", [])
    if not items:
        return JsonResponse({"error": "No bill items provided."}, status=400)

    with transaction.atomic():
        bill = Bill.objects.create(grand_total=Decimal("0.00"))
        grand_total = Decimal("0.00")

        for item in items:
            try:
                product = Product.objects.select_for_update().get(barcode=item["barcode"])
            except Product.DoesNotExist:
                return JsonResponse({"error": f"Product not found for barcode {item['barcode']}."}, status=404)

            quantity = int(item["quantity"])
            if quantity <= 0:
                return JsonResponse({"error": "Quantity must be greater than zero."}, status=400)

            if product.stock < quantity:
                return JsonResponse({"error": f"Not enough stock for {product.name}."}, status=400)

            price = Decimal(str(product.price))
            total = price * quantity
            BillItem.objects.create(
                bill=bill,
                product=product,
                quantity=quantity,
                price=price,
                total=total,
            )
            product.stock -= quantity
            product.save(update_fields=["stock"])
            grand_total += total

        bill.grand_total = grand_total
        bill.save(update_fields=["grand_total"])

    return JsonResponse({"message": "Bill saved successfully.", "bill_id": bill.id, "grand_total": str(bill.grand_total)})
