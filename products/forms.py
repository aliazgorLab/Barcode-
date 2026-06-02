from django import forms

from .models import Product


class ProductForm(forms.ModelForm):
    class Meta:
        model = Product
        fields = ["barcode", "name", "price", "stock"]
        widgets = {
            "barcode": forms.TextInput(attrs={"class": "form-control", "placeholder": "123456789"}),
            "name": forms.TextInput(attrs={"class": "form-control", "placeholder": "Product name"}),
            "price": forms.NumberInput(attrs={"class": "form-control", "step": "0.01"}),
            "stock": forms.NumberInput(attrs={"class": "form-control", "min": "0"}),
        }
