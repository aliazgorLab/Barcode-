from django.contrib import messages
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST
from django.views.generic import View

from .forms import ProductForm
from .models import Product


class ProductManagementView(View):
    template_name = "products/product_management.html"

    def get(self, request):
        form = ProductForm()
        edit_id = request.GET.get("edit")
        if edit_id:
            product = get_object_or_404(Product, pk=edit_id)
            form = ProductForm(instance=product)
        products = Product.objects.order_by("name")
        return render(request, self.template_name, {"form": form, "products": products, "edit_id": edit_id})

    def post(self, request):
        product_id = request.POST.get("product_id")
        instance = Product.objects.filter(pk=product_id).first() if product_id else None
        form = ProductForm(request.POST, instance=instance)
        if form.is_valid():
            form.save()
            messages.success(request, "Product saved successfully.")
            return redirect("products:list")
        products = Product.objects.order_by("name")
        return render(request, self.template_name, {"form": form, "products": products, "edit_id": product_id})


@require_POST
def product_delete(request, pk):
    product = get_object_or_404(Product, pk=pk)
    product.delete()
    messages.success(request, "Product deleted.")
    return redirect("products:list")


class ProductByBarcodeApiView(View):
    def get(self, request, barcode):
        product = get_object_or_404(Product, barcode=barcode)
        return JsonResponse({"barcode": product.barcode, "name": product.name, "price": float(product.price)})
